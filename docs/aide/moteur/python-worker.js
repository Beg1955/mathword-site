// Python de la calculatrice (python.html) : Pyodide (CPython compilé pour le navigateur) dans un « worker »,
// pour que la page reste utilisable pendant un calcul et qu'on puisse arrêter une boucle sans fin.
// Messages reçus : { type: 'demarrer', base } puis { type: 'executer', code, reponses, graine, prelude }, { type: 'verifier', code, prelude, reference, tests, graine } ou { type: 'evaluer', expr }.
// Messages envoyés : pret, sortie (texte, erreur), entree (invite), fin (ok, erreur), echec.
let py = null, file = [], minuterie = null, numpyCharge = false;

function envoyer() {
  if (file.length) { postMessage({ type: 'sortie', morceaux: file }); file = []; }
  minuterie = null;
}
// sorties regroupées (un print dans une grande boucle ne doit pas saturer la page)
function ecrire(texte, erreur) {
  const d = file[file.length - 1];
  if (d && d.erreur === !!erreur) d.texte += texte; else file.push({ texte, erreur: !!erreur });
  if (!minuterie) minuterie = setTimeout(envoyer, 40);
}

const PREPARATION = `
import sys, builtins, random, traceback

class _Flux:
    def __init__(self, erreur): self.erreur = erreur
    def write(self, s):
        _mw.ecrire(s, self.erreur)
        return len(s)
    def flush(self): pass
    def isatty(self): return False

sys.stdout = _Flux(False)
sys.stderr = _Flux(True)

class _DemandeEntree(BaseException):
    pass

_reponses = []
_entrees_lues = 0

def _input(invite=''):
    global _entrees_lues
    if _entrees_lues < len(_reponses):
        r = _reponses[_entrees_lues]
        _entrees_lues += 1
        print(str(invite) + r)
        return r
    raise _DemandeEntree(str(invite))

builtins.input = _input
_espace = {}

def _nouvel_espace():
    global _espace
    _espace = {'__name__': '__main__', '__builtins__': builtins}

def _decrire(e):
    # type, message, ligne et texte de la ligne dans le programme de l'utilisateur
    ligne = None
    if isinstance(e, SyntaxError) and e.filename in ('<programme>', '<console>'):
        ligne = e.lineno
    else:
        for f in traceback.extract_tb(e.__traceback__):
            if f.filename in ('<programme>', '<console>'):
                ligne = f.lineno
    msg = e.msg if isinstance(e, SyntaxError) else (str(e) if e.args else '')
    return [type(e).__name__, msg, ligne]

def _executer(code, reponses, graine, prelude=''):
    global _reponses, _entrees_lues
    _reponses = list(reponses)
    _entrees_lues = 0
    random.seed(graine)
    _nouvel_espace()
    try:
        if prelude:
            exec(compile(prelude, '<prelude>', 'exec'), _espace)
        # numpy.random suit la meme graine (relance apres input() : memes tirages)
        if 'numpy' in sys.modules:
            sys.modules['numpy'].random.seed(graine % 2**32)
        exec(compile(code, '<programme>', 'exec'), _espace)
        return ['ok']
    except _DemandeEntree as d:
        return ['entree', str(d)]
    except BaseException as e:
        return ['erreur'] + _decrire(e)

def _egal(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(a - b) <= 1e-9 * max(1, abs(b))
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return len(a) == len(b) and all(_egal(x, y) for x, y in zip(a, b))
    return a == b

def _verifier(code, prelude, reference, tests, graine):
    # le script de l'eleve est execute, puis chaque test est calcule avec son script et avec le corrige
    r = _executer(code, [], graine, prelude)
    if r[0] != 'ok':
        return r
    ref = {'__name__': '__main__', '__builtins__': builtins}
    exec(compile(prelude, '<prelude>', 'exec'), ref)
    exec(compile(reference, '<corrige>', 'exec'), ref)
    res = []
    for t in tests:
        random.seed(graine)
        attendu = eval(t, ref)
        random.seed(graine)
        try:
            obtenu = eval(compile(t, '<test>', 'eval'), _espace)
        except _DemandeEntree:
            res.append([t, False, '', repr(attendu), ['input', 'input()', None]])
            continue
        except BaseException as e:
            res.append([t, False, '', repr(attendu), _decrire(e)])
            continue
        res.append([t, _egal(obtenu, attendu), repr(obtenu), repr(attendu), None])
    return ['verifie', res]

def _importer(lignes):
    # importations ajoutees automatiquement dans l'espace de la console (np, rd)
    exec(compile(lignes, '<prelude>', 'exec'), _espace)

def _evaluer(expr):
    global _reponses, _entrees_lues
    _reponses = []
    _entrees_lues = 0
    try:
        try:
            c = compile(expr, '<console>', 'eval')
        except SyntaxError:
            exec(compile(expr, '<console>', 'exec'), _espace)
            return ['ok']
        v = eval(c, _espace)
        if v is not None:
            print(repr(v))
        return ['ok']
    except _DemandeEntree as d:
        return ['erreur', 'input', 'input() dans la console', None]
    except BaseException as e:
        return ['erreur'] + _decrire(e)
`;

// traduction d'un programme Python en programme de la calculatrice (module vers_calc, chargé au démarrage)
const VERS_CALC = String.raw`# Traduction d'un programme Python en programme de la calculatrice MathWord (langage de programme.mac) :
#   def f(a, b): ...      ->  f(a,b) := [instruction, ..., resultat]
#   x = e                 ->  x : e            if / elif / else  ->  si(c, [...], [...])
#   while c:              ->  tantque(c, [...])
#   for k in range(a, b)  ->  pour(k, a, b-1, [...])        for x in L  ->  pour(x, L, [...])
#   print(a, b)           ->  afficher(a, b)   return e (au milieu)  ->  renvoyer(e)
# Les listes de la calculatrice commencent a 1 : L[i] devient L[i+1].
import ast

MOTS_CALC = {'si', 'alors', 'sinon', 'tantque', 'faire', 'pour', 'de', 'jusqua', 'pas', 'dans', 'and', 'or', 'not'}
FONCTIONS = {
    'sqrt': 'sqrt', 'exp': 'exp', 'sin': 'sin', 'cos': 'cos', 'tan': 'tan', 'asin': 'asin', 'acos': 'acos', 'atan': 'atan',
    'floor': 'floor', 'ceil': 'ceiling', 'fabs': 'abs', 'abs': 'abs', 'factorial': 'factorial', 'comb': 'binomial',
    'gcd': 'gcd', 'lcm': 'lcm', 'isqrt': 'isqrt', 'float': 'float', 'round': 'round', 'int': 'truncate', 'trunc': 'truncate',
    'len': 'length', 'sum': 'lsum', 'sorted': 'sort',
}
PRIO = {ast.Or: 1, ast.And: 2}
APPROCHEES = {'sqrt', 'exp', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan'}


class NonTraduit(Exception):
    pass


class Traducteur:
    def __init__(self, noms_calc):
        self.noms_calc = set(noms_calc)
        self.avert = []
        self.renommes = {}
        self.aux = 0
        self.constantes = set()   # pi, e importes de math
        self.locaux = set()       # parametres et variables de la fonction en cours

    def note(self, t):
        if t not in self.avert:
            self.avert.append(t)

    def nom(self, n):
        if n in self.renommes:
            return self.renommes[n]
        if n in MOTS_CALC:
            self.renommes[n] = n + '2'
            self.note('« %s » est un mot reserve de la calculatrice : renomme %s2' % (n, n))
            return n + '2'
        return n

    # ---------------- expressions : (texte, priorite) ----------------
    # priorites : 1 or, 2 and, 3 not, 4 comparaison, 5 + -, 6 * /, 7 - unaire, 8 ^, 9 atome
    def ex(self, e):
        par = lambda x, p: '(' + x[0] + ')' if x[1] < p else x[0]
        if isinstance(e, ast.Constant):
            v = e.value
            if isinstance(v, bool):
                return ('true' if v else 'false', 9)
            if isinstance(v, (int, float)):
                t = repr(v)
                if t in ('inf', 'nan'):
                    raise NonTraduit('valeur %s' % t)
                return (t, 9) if v >= 0 else (t, 7)
            if isinstance(v, str):
                return ('"' + v.replace('"', "'") + '"', 9)
            if v is None:
                raise NonTraduit('None')
            raise NonTraduit('constante %r' % (v,))
        if isinstance(e, ast.Name):
            if e.id in ('pi', 'e') and e.id in self.constantes and e.id not in self.locaux:
                return ('%' + e.id, 9)
            if e.id in ('True', 'False'):
                return (e.id.lower(), 9)
            return (self.nom(e.id), 9)
        if isinstance(e, ast.BinOp):
            a, b = self.ex(e.left), self.ex(e.right)
            o = type(e.op)
            if o is ast.Add:
                return (par(a, 5) + '+' + par(b, 6), 5)
            if o is ast.Sub:
                return (par(a, 5) + '-' + par(b, 6), 5)
            if o is ast.Mult:
                return (par(a, 6) + '*' + par(b, 7), 6)
            if o is ast.Div:
                # en Python, / donne toujours une valeur approchee : float(...) sauf si un des nombres est deja decimal
                if self.decimal(e.left) and not isinstance(e.left, ast.Name) or self.decimal(e.right):
                    return (par(a, 6) + '/' + par(b, 7), 6)
                self.approche = True
                return ('float(' + par(a, 6) + '/' + par(b, 7) + ')', 9)
            if o is ast.Pow:
                return (par(a, 9) + '^' + par(b, 8), 8)
            if o is ast.FloorDiv:
                return ('floor(' + par(a, 6) + '/' + par(b, 7) + ')', 9)
            if o is ast.Mod:
                return ('mod(' + a[0] + ',' + b[0] + ')', 9)
            raise NonTraduit('operateur ' + type(e.op).__name__)
        if isinstance(e, ast.UnaryOp):
            a = self.ex(e.operand)
            if isinstance(e.op, ast.USub):
                return ('-' + par(a, 7), 7)
            if isinstance(e.op, ast.UAdd):
                return a
            if isinstance(e.op, ast.Not):
                return ('not ' + par(a, 3), 3)
            raise NonTraduit('operateur ' + type(e.op).__name__)
        if isinstance(e, ast.BoolOp):
            p = PRIO[type(e.op)]
            mot = ' and ' if isinstance(e.op, ast.And) else ' or '
            return (mot.join(par(self.ex(v), p + 1) for v in e.values), p)
        if isinstance(e, ast.Compare):
            parts, g = [], e.left
            for op, d in zip(e.ops, e.comparators):
                s = {ast.Eq: '=', ast.NotEq: '#', ast.Lt: '<', ast.LtE: '<=', ast.Gt: '>', ast.GtE: '>='}.get(type(op))
                if s is None:
                    raise NonTraduit('comparaison « %s »' % type(op).__name__)
                parts.append(par(self.ex(g), 5) + s + par(self.ex(d), 5))
                g = d
            return (' and '.join(parts), 4) if len(parts) == 1 else (' and '.join(parts), 2)
        if isinstance(e, ast.List) or isinstance(e, ast.Tuple):
            return ('[' + ','.join(self.ex(x)[0] for x in e.elts) + ']', 9)
        if isinstance(e, ast.Subscript):
            base = self.ex(e.value)
            if isinstance(e.slice, ast.Slice):
                raise NonTraduit('tranche de liste L[a:b]')
            i = e.slice
            if isinstance(i, ast.Constant) and isinstance(i.value, int) and not isinstance(i.value, bool):
                if i.value >= 0:
                    return (par(base, 9) + '[' + str(i.value + 1) + ']', 9)
                if i.value == -1:
                    return ('last(' + base[0] + ')', 9)
                return (par(base, 9) + '[length(' + base[0] + ')' + str(i.value + 1) + ']', 9)
            if isinstance(i, ast.UnaryOp) and isinstance(i.op, ast.USub) and isinstance(i.operand, ast.Constant):
                k = i.operand.value
                return ('last(' + base[0] + ')', 9) if k == 1 else (par(base, 9) + '[length(' + base[0] + ')-' + str(k - 1) + ']', 9)
            return (par(base, 9) + '[' + self.plus1(i) + ']', 9)
        if isinstance(e, ast.Call):
            return self.appel(e)
        if isinstance(e, ast.Attribute):
            if isinstance(e.value, ast.Name) and e.value.id == 'math' and e.attr in ('pi', 'e'):
                return ('%' + e.attr, 9)
            raise NonTraduit('attribut .' + e.attr)
        if isinstance(e, ast.ListComp):
            if len(e.generators) != 1 or e.generators[0].ifs or not isinstance(e.generators[0].target, ast.Name):
                raise NonTraduit('liste en comprehension avec condition ou plusieurs for')
            g = e.generators[0]
            v = self.nom(g.target.id)
            r = self.intervalle(g.iter)
            if r:
                return ('makelist(' + self.ex(e.elt)[0] + ',' + v + ',' + r[0] + ',' + r[1] + ')', 9)
            return ('makelist(' + self.ex(e.elt)[0] + ',' + v + ',' + self.ex(g.iter)[0] + ')', 9)
        if isinstance(e, ast.IfExp):
            raise NonTraduit('expression « a if c else b » (ecrire un if)')
        if isinstance(e, ast.JoinedStr):
            raise NonTraduit('chaine f"..." (ecrire print avec plusieurs valeurs)')
        raise NonTraduit(type(e).__name__)

    def decimal(self, e):
        # l'expression contient-elle deja un nombre decimal ou un calcul approche (le resultat est alors decimal) ?
        for n in ast.walk(e):
            if isinstance(n, ast.Constant) and isinstance(n.value, float):
                return True
            if isinstance(n, ast.BinOp) and isinstance(n.op, ast.Div):
                return True
            if isinstance(n, ast.Call) and getattr(n.func, 'id', getattr(n.func, 'attr', '')) in APPROCHEES | {'log', 'random', 'uniform', 'float'}:
                return True
        return False

    def plus1(self, i):
        # indice Python (a partir de 0) -> indice de la calculatrice (a partir de 1)
        if isinstance(i, ast.BinOp) and isinstance(i.op, ast.Sub) and isinstance(i.right, ast.Constant) and i.right.value == 1:
            return self.ex(i.left)[0]
        if isinstance(i, ast.BinOp) and isinstance(i.op, ast.Sub) and isinstance(i.right, ast.Constant) and isinstance(i.right.value, int):
            return self.ex(i.left)[0] + '-' + str(i.right.value - 1)
        x = self.ex(i)
        return (x[0] if x[1] >= 5 else '(' + x[0] + ')') + '+1'

    def moins1(self, b):
        # borne de fin de range (exclue) -> borne de pour (atteinte)
        if isinstance(b, ast.Constant) and isinstance(b.value, int):
            return str(b.value - 1)
        if isinstance(b, ast.BinOp) and isinstance(b.op, ast.Add) and isinstance(b.right, ast.Constant) and b.right.value == 1:
            return self.ex(b.left)[0]
        x = self.ex(b)
        return (x[0] if x[1] >= 5 else '(' + x[0] + ')') + '-1'

    def plus1fin(self, b):
        if isinstance(b, ast.Constant) and isinstance(b.value, int):
            return str(b.value + 1)
        if isinstance(b, ast.BinOp) and isinstance(b.op, ast.Sub) and isinstance(b.right, ast.Constant) and b.right.value == 1:
            return self.ex(b.left)[0]
        x = self.ex(b)
        return (x[0] if x[1] >= 5 else '(' + x[0] + ')') + '+1'

    def intervalle(self, it):
        # range(...) -> (debut, fin atteinte[, pas]) ; None si ce n'est pas un range
        if not (isinstance(it, ast.Call) and isinstance(it.func, ast.Name) and it.func.id == 'range'):
            return None
        a = it.args
        if len(a) == 1:
            return ('0', self.moins1(a[0]))
        if len(a) == 2:
            return (self.ex(a[0])[0], self.moins1(a[1]))
        if len(a) == 3:
            p = a[2]
            neg = (isinstance(p, ast.UnaryOp) and isinstance(p.op, ast.USub)) or (isinstance(p, ast.Constant) and p.value < 0)
            pos = isinstance(p, ast.Constant) and p.value > 0
            if not (neg or pos):
                self.note('range avec un pas variable : la borne de fin est a verifier')
            return (self.ex(a[0])[0], self.plus1fin(a[1]) if neg else self.moins1(a[1]), self.ex(p)[0])
        raise NonTraduit('range sans argument')

    def appel(self, e):
        A = [self.ex(x)[0] for x in e.args]
        if e.keywords:
            raise NonTraduit('argument nomme dans un appel')
        f = e.func
        if isinstance(f, ast.Attribute) and isinstance(f.value, ast.Name) and f.value.id in ('math', 'random'):
            f = ast.Name(id=f.attr)
        if not isinstance(f, ast.Name):
            raise NonTraduit('appel de methode .' + getattr(f, 'attr', '?') + '(...)')
        n = f.id
        if n == 'log':
            self.approche = True
            if len(A) == 1:
                return ('float(ln(' + A[0] + '))', 9)
            return ('float(ln(' + A[0] + ')/ln(' + A[1] + '))', 9)
        if n in ('log10', 'log2'):
            self.approche = True
            return ('float(ln(' + A[0] + ')/ln(' + ('10' if n == 'log10' else '2') + '))', 9)
        if n in ('min', 'max'):
            return (('l' + n if len(A) == 1 else n) + '(' + ','.join(A) + ')', 9)
        if n == 'random' and not A:
            return ('random(1.0)', 9)
        if n == 'randint':
            return ('(' + A[0] + '+random(' + A[1] + '-' + A[0] + '+1))', 9) if A[0] != '0' else ('random(' + A[1] + '+1)', 9)
        if n == 'randrange':
            if len(A) == 1:
                return ('random(' + A[0] + ')', 9)
            return ('(' + A[0] + '+random(' + A[1] + '-' + A[0] + '))', 9)
        if n == 'uniform':
            return ('(' + A[0] + '+(' + A[1] + '-' + A[0] + ')*random(1.0))', 9)
        if n == 'list' and len(e.args) == 1 and isinstance(e.args[0], ast.Call) and getattr(e.args[0].func, 'id', '') == 'reversed':
            return ('reverse(' + self.ex(e.args[0].args[0])[0] + ')', 9)
        if n == 'list' and len(A) == 1:
            r = self.intervalle(e.args[0])
            if r and len(r) == 2:
                return ('makelist(k,k,' + r[0] + ',' + r[1] + ')', 9)
            return (A[0], 9)
        if n in APPROCHEES and not any(self.decimal(x) for x in e.args):
            # sqrt, exp, sin... donnent en Python une valeur approchee
            self.approche = True
            return ('float(' + FONCTIONS[n] + '(' + ','.join(A) + '))', 9)
        if n in FONCTIONS:
            return (FONCTIONS[n] + '(' + ','.join(A) + ')', 9)
        if n in ('print', 'input', 'str', 'range', 'enumerate', 'zip', 'dict', 'set', 'type', 'isinstance', 'map', 'filter'):
            raise NonTraduit('%s(...) dans une expression' % n)
        return (self.nom(n) + '(' + ','.join(A) + ')', 9)

    # ---------------- instructions -> liste de textes ----------------
    def bloc(self, L, valeur=False):
        out = []
        L = [s for s in L if not (isinstance(s, ast.Expr) and isinstance(s.value, ast.Constant) and isinstance(s.value.value, str))]
        for n, s in enumerate(L):
            der = valeur and n == len(L) - 1
            out.extend(self.instr(s, der))
        return out

    def crochets(self, L):
        return '[' + ','.join(L) + ']'

    def instr(self, s, der):
        if isinstance(s, (ast.Import, ast.ImportFrom)):
            mods = [a.name for a in s.names] if isinstance(s, ast.Import) else [s.module]
            for m in mods:
                if m not in ('math', 'random'):
                    self.note('module %s : non disponible dans la calculatrice' % m)
            return []
        if isinstance(s, ast.Pass):
            return []
        if isinstance(s, ast.Return):
            if s.value is None:
                raise NonTraduit('return sans valeur')
            v = self.ex(s.value)[0]
            return [v] if der else ['renvoyer(' + v + ')']
        if isinstance(s, ast.Assign):
            if len(s.targets) != 1:
                raise NonTraduit('affectation multiple a = b = ...')
            t = s.targets[0]
            if isinstance(t, ast.Tuple) and isinstance(s.value, ast.Tuple) and len(t.elts) == len(s.value.elts):
                # a, b = b, a % b : valeurs calculees d'abord (variables auxiliaires)
                cibles = [self.cible(x) for x in t.elts]
                vals = [self.ex(v)[0] for v in s.value.elts]
                lus = {n.id for v in s.value.elts for n in ast.walk(v) if isinstance(n, ast.Name)}
                ecrits = {x.id for x in t.elts if isinstance(x, ast.Name)}
                if not (lus & ecrits):
                    return [c + ':' + v for c, v in zip(cibles, vals)]
                aux = []
                for v in vals:
                    self.aux += 1
                    aux.append('aux' + str(self.aux))
                return [a + ':' + v for a, v in zip(aux, vals)] + [c + ':' + a for c, a in zip(cibles, aux)]
            return [self.cible(t) + ':' + self.ex(s.value)[0]]
        if isinstance(s, ast.AugAssign):
            c = self.cible(s.target)
            fausse = ast.BinOp(left=s.target, op=s.op, right=s.value)
            return [c + ':' + self.ex(fausse)[0]]
        if isinstance(s, ast.Expr):
            v = s.value
            if isinstance(v, ast.Call) and isinstance(v.func, ast.Name) and v.func.id == 'print':
                if v.keywords:
                    self.note('print(..., sep=..., end=...) : options ignorees')
                return ['afficher(' + ','.join(self.ex(a)[0] for a in v.args) + ')']
            if isinstance(v, ast.Call) and isinstance(v.func, ast.Attribute) and v.func.attr == 'append' and len(v.args) == 1:
                L = self.cible(v.func.value)
                return [L + ':endcons(' + self.ex(v.args[0])[0] + ',' + L + ')']
            if isinstance(v, ast.Call) and isinstance(v.func, ast.Attribute):
                raise NonTraduit('methode .%s(...)' % v.func.attr)
            return [self.ex(v)[0]]
        if isinstance(s, ast.If):
            c = self.ex(s.test)[0]
            a = self.crochets(self.bloc(s.body, der))
            if s.orelse:
                return ['si(' + c + ',' + a + ',' + self.crochets(self.bloc(s.orelse, der)) + ')']
            return ['si(' + c + ',' + a + ')']
        if isinstance(s, ast.While):
            if s.orelse:
                raise NonTraduit('while ... else')
            return ['tantque(' + self.ex(s.test)[0] + ',' + self.crochets(self.bloc(s.body)) + ')']
        if isinstance(s, ast.For):
            if s.orelse:
                raise NonTraduit('for ... else')
            if not isinstance(s.target, ast.Name):
                raise NonTraduit('for avec plusieurs variables')
            v = self.nom(s.target.id)
            corps = self.crochets(self.bloc(s.body))
            r = self.intervalle(s.iter)
            if r:
                return ['pour(' + ','.join([v] + list(r)) + ',' + corps + ')']
            if isinstance(s.iter, ast.Call) and getattr(s.iter.func, 'id', '') in ('enumerate', 'zip'):
                raise NonTraduit('for avec %s(...)' % s.iter.func.id)
            return ['pour(' + v + ',' + self.ex(s.iter)[0] + ',' + corps + ')']
        if isinstance(s, (ast.Break, ast.Continue)):
            raise NonTraduit('%s (le langage de la calculatrice n\'en a pas : mettre la condition dans tantque)' % type(s).__name__.lower())
        if isinstance(s, ast.FunctionDef):
            raise NonTraduit('fonction definie dans une autre fonction')
        raise NonTraduit('instruction ' + type(s).__name__)

    def cible(self, t):
        if isinstance(t, ast.Name):
            return self.nom(t.id)
        if isinstance(t, ast.Subscript):
            return self.ex(t)[0]
        raise NonTraduit('affectation a ' + type(t).__name__)

    # ---------------- programme ----------------
    def programme(self, code):
        arbre = ast.parse(code)
        lignes = []
        defs = [s for s in arbre.body if isinstance(s, ast.FunctionDef)]
        for d in defs:
            if d.name in self.noms_calc or d.name in MOTS_CALC:
                self.renommes[d.name] = d.name + '2'
                self.note('« %s » est deja le nom d\'une fonction de la calculatrice : renommee %s2' % (d.name, d.name))
        groupe = []

        def vider():
            if groupe:
                lignes.append('[' + ','.join(groupe) + ']')
                groupe.clear()
        for s in ast.walk(arbre):
            if isinstance(s, ast.ImportFrom) and s.module == 'math':
                self.constantes |= {a.name for a in s.names if a.name in ('pi', 'e', '*')}
        if '*' in self.constantes:
            self.constantes |= {'pi', 'e'}
        self.approche = False
        for s in arbre.body:
            try:
                if isinstance(s, ast.FunctionDef):
                    vider()
                    a = s.args
                    if a.defaults or a.vararg or a.kwarg or a.kwonlyargs:
                        raise NonTraduit('parametres par defaut ou *args')
                    self.locaux = {x.arg for x in a.args} | {n.id for n in ast.walk(s) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)}
                    params = [self.nom(x.arg) for x in a.args]
                    corps_py = [x for x in s.body if not (isinstance(x, ast.Expr) and isinstance(x.value, ast.Constant))]
                    if len(corps_py) == 1 and isinstance(corps_py[0], ast.Return) and corps_py[0].value is not None and params:
                        # def f(x): return ... : fonction f(x) := expression
                        lignes.append(self.nom(s.name) + '(' + ','.join(params) + ') := ' + self.ex(corps_py[0].value)[0])
                    else:
                        corps = self.bloc(s.body, valeur=True)
                        if not corps:
                            raise NonTraduit('fonction vide')
                        lignes.append(self.nom(s.name) + '(' + ','.join(params) + ') := [' + ','.join(corps) + ']')
                    self.locaux = set()
                elif isinstance(s, (ast.Import, ast.ImportFrom)):
                    self.instr(s, False)
                elif (isinstance(s, ast.Expr) and isinstance(s.value, ast.Call) and getattr(s.value.func, 'id', '') == 'print'
                      and len(s.value.args) == 1 and not s.value.keywords and not groupe):
                    # print(f(3)) : une ligne de calcul
                    lignes.append(self.ex(s.value.args[0])[0])
                elif isinstance(s, ast.Assign) and len(s.targets) == 1 and isinstance(s.targets[0], ast.Name) and not groupe:
                    lignes.append(self.nom(s.targets[0].id) + ':=' + self.ex(s.value)[0])
                elif isinstance(s, ast.Expr) and isinstance(s.value, ast.Constant):
                    pass
                else:
                    groupe.extend(self.instr(s, False))
            except NonTraduit as x:
                ligne = getattr(s, 'lineno', '?')
                self.note('ligne %s non traduite : %s' % (ligne, x))
        vider()
        if self.approche:
            self.note('float(...) : valeur approchee (decimale), comme en Python ; sans float, la calculatrice garde les valeurs exactes')
        return lignes


def vers_calc(code, noms_calc=()):
    t = Traducteur(noms_calc)
    try:
        lignes = t.programme(code)
    except SyntaxError as e:
        return {'lignes': [], 'avertissements': ['erreur de syntaxe ligne %s : %s' % (e.lineno, e.msg)]}
    return {'lignes': lignes, 'avertissements': t.avert}
`;

// importations habituelles ajoutées quand le programme utilise np. ou rd. sans les importer (conventions des cours :
// import numpy as np, import numpy.random as rd) ; une ligne de la sortie le signale
function importsAuto(texte, deja = '') {
  const t = (texte || '').replace(/#.*$/gm, ''), d = deja.replace(/#.*$/gm, '');
  const defini = n => new RegExp('\\bas\\s+' + n + '\\b|^\\s*' + n + '\\s*=|\\bimport\\s+' + n + '\\b', 'm').test(t + '\n' + d);
  const L = [];
  if (/\bnp\s*\./.test(t) && !defini('np')) L.push('import numpy as np');
  if (/\brd\s*\./.test(t) && !defini('rd')) L.push('import numpy.random as rd');
  return L;
}

onmessage = async e => {
  const m = e.data;
  try {
    if (m.type === 'executer' || m.type === 'verifier' || m.type === 'evaluer') {
      const auto = importsAuto(m.type === 'evaluer' ? m.expr : m.code, m.type === 'evaluer' ? '' : (m.prelude || ''));
      if (auto.length) {
        if (m.type === 'evaluer') {
          // dans la console : seulement si np ou rd n'existent pas encore dans l'espace du programme
          const manque = auto.filter(l => !py.runPython('"' + l.split(' ').pop() + '" in _espace'));
          if (manque.length) { m.prelude2 = manque.join('\n'); ecrire('# ' + manque.join(' ; ') + ' (ajouté automatiquement)\n'); }
        } else {
          m.prelude = (m.prelude ? m.prelude + '\n' : '') + auto.join('\n');
          ecrire('# ' + auto.join(' ; ') + ' (ajouté automatiquement)\n');
        }
      }
    }
    if (m.type === 'demarrer') {
      const { loadPyodide } = await import(m.base + 'pyodide-module.js');
      const module = (await import(m.base + 'pyodide.asm.js')).default;
      py = await loadPyodide({ indexURL: m.base, createPyodideModule: module });
      py.registerJsModule('_mw', { ecrire });
      py.runPython('import _mw\n' + PREPARATION);
      py.FS.writeFile('/home/pyodide/vers_calc.py', VERS_CALC);
      py.runPython('import sys\nif "/home/pyodide" not in sys.path: sys.path.insert(0, "/home/pyodide")');
      postMessage({ type: 'pret', version: py.runPython('import sys; sys.version.split()[0]') });
      return;
    }
    // numpy (paquet Pyodide fourni avec la page, dans le dossier de Pyodide) : chargé à la première importation
    const source = [m.code, m.expr, m.prelude, m.prelude2, m.reference].filter(Boolean).join('\n');
    if (!numpyCharge && /(^|[\n;])\s*(import|from)\s+numpy\b/.test(source)) {
      postMessage({ type: 'etat', message: 'Chargement de numpy…' });
      await py.loadPackage('numpy', { messageCallback: () => {}, errorCallback: () => {} });
      // nombres affichés -0.45 et non np.float64(-0.45) (écriture de numpy 2, déroutante pour les élèves)
      py.runPython('import numpy\nnumpy.set_printoptions(legacy="1.25")');
      numpyCharge = true;
    }
    let r;
    if (m.type === 'executer') r =py.globals.get('_executer')(m.code, py.toPy(m.reponses || []), m.graine, m.prelude || '');
    else if (m.type === 'verifier') r = py.globals.get('_verifier')(m.code, m.prelude || '', m.reference, py.toPy(m.tests), m.graine);
    else if (m.type === 'evaluer') {
      if (m.prelude2) py.globals.get('_importer')(m.prelude2);
      r = py.globals.get('_evaluer')(m.expr);
    }
    else if (m.type === 'versCalc') {
      const f = py.runPython('import json, vers_calc\nlambda code, noms: json.dumps(vers_calc.vers_calc(code, json.loads(noms)))');
      const t = f(m.code, JSON.stringify(m.noms || [])); f.destroy();
      postMessage({ type: 'traduit', resultat: JSON.parse(t) });
      return;
    }
    const l = r.toJs(); r.destroy();
    envoyer();
    postMessage({ type: 'fin', resultat: l });
  } catch (err) {
    envoyer();
    postMessage({ type: 'echec', message: String(err && err.message || err) });
  }
};
