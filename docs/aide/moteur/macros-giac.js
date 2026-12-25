/* Traduction en Giac des macros Maxima de l'utilisateur.
   Chaque définition est séparée par une ligne « //---- nom ». Les variables locales commencent
   toutes par « mw » pour ne jamais se confondre avec les lettres des expressions de l'utilisateur.
   Source Maxima de référence : Bureau\maxfile\macros\*.mac */
(function (racine) {
  const SOURCE = String.raw`
//---- matrix (Maxima) : matrix([1,2],[3,4])
mwmatrix:=proc() return tail(args); end
//---- gcdex de deux entiers : [u, v, pgcd]
mwgcdexentiers(mwa,mwb):={ local mwr0,mwr1,mws0,mws1,mwt0,mwt1,mwq,mwx;
  mwr0:=mwa; mwr1:=mwb; mws0:=1; mws1:=0; mwt0:=0; mwt1:=1;
  while (mwr1!=0) {
    mwq:=sign(mwr0)*sign(mwr1)*iquo(abs(mwr0),abs(mwr1));
    mwx:=mwr0-mwq*mwr1; mwr0:=mwr1; mwr1:=mwx;
    mwx:=mws0-mwq*mws1; mws0:=mws1; mws1:=mwx;
    mwx:=mwt0-mwq*mwt1; mwt0:=mwt1; mwt1:=mwx;
  }
  return [mws0,mwt0,mwr0];
}
//---- gcdex (Maxima) ; entiers : algorithme d'Euclide avec quotient tronqué, comme Maxima (mêmes signes)
mwgcdex:=proc() local mwA,mwv,mwL,mwr,mwc;
  mwA:=tail(args);
  if (size(mwA)>2) { mwv:=mwA[2]; } else { mwL:=lname([mwA[0],mwA[1]]); if (size(mwL)>0) { mwv:=mwL[0]; } else { mwv:=0; } }
  if (mwv==0) { return mwgcdexentiers(mwA[0],mwA[1]); }
  mwr:=egcd(mwA[0],mwA[1],mwv); mwc:=lcoeff(mwr[2],mwv);
  return [normal(mwr[0]/mwc),normal(mwr[1]/mwc),normal(mwr[2]/mwc)];
end
//---- makelist (Maxima), à partir d'une liste d'arguments
mwmakelistL(mwA):={ local mwe,mwv,mwlo,mwhi,mwst,mwk,mwr;
  mwe:=mwA[0]; mwr:=[];
  if (size(mwA)<2) { error("makelist : il manque des arguments."); }
  if (size(mwA)==2) {
    if (type(mwA[1])!=integer) { error("creerliste : il manque la limite, par exemple creerliste(k^2,k,5)."); }
    for (mwk:=1;mwk<=mwA[1];mwk++) { mwr:=append(mwr,mwe); } return mwr;
  }
  mwv:=mwA[1];
  if (type(mwv)!=identifier) { error("creerliste : le deuxième argument doit être une variable, par exemple k."); }
  if (size(mwA)==3) {
    if (type(mwA[2])==vector) { for mwk in mwA[2] do mwr:=append(mwr,subst(mwe,mwv=mwk)); od; return mwr; }
    mwlo:=1; mwhi:=mwA[2]; mwst:=1;
  } else { mwlo:=mwA[2]; mwhi:=mwA[3]; if (size(mwA)>4) { mwst:=mwA[4]; } else { mwst:=1; } }
  if (mwst==0) { error("makelist : le pas ne peut pas être nul."); }
  mwk:=mwlo;
  while ((mwst>0 and mwk<=mwhi) or (mwst<0 and mwk>=mwhi)) { mwr:=append(mwr,subst(mwe,mwv=mwk)); mwk:=mwk+mwst; }
  return mwr;
}
//----
mwmakelist:=proc() return mwmakelistL(tail(args)); end
//---- creerliste d'une expression aléatoire : l'expression (non évaluée) est recalculée pour chaque terme
mwmakelistalea:=proc() local mwA,mwe,mwv,mwlo,mwhi,mwk,mwr;
  mwA:=tail(args); mwe:=mwA[0]; mwr:=[];
  if (size(mwA)==2) { for (mwk:=1;mwk<=eval(mwA[1]);mwk++) { mwr:=append(mwr,eval(mwe)); } return mwr; }
  mwv:=mwA[1];
  if (size(mwA)==3) { mwlo:=1; mwhi:=eval(mwA[2]); } else { mwlo:=eval(mwA[2]); mwhi:=eval(mwA[3]); }
  for (mwk:=mwlo;mwk<=mwhi;mwk++) { mwr:=append(mwr,eval(subst(mwe,mwv=mwk))); }
  return mwr;
end
//---- limit (Maxima) : limit(f, x, a) ou limit(f, x, a, plus/minus) ; inf et minf sont les infinis de Maxima
mwlimit:=proc() local mwA;
  mwA:=tail(args);
  // appel écrit en texte : dans un proc, limit traite mal les variables reçues en argument (comme sum et rsolve)
  if (size(mwA)==4) { if (string(mwA[3])=="plus") { return expr("limit("+string(mwA[0])+","+string(mwA[1])+","+string(mwA[2])+",1)"); } if (string(mwA[3])=="minus") { return expr("limit("+string(mwA[0])+","+string(mwA[1])+","+string(mwA[2])+",-1)"); } }
  return expr("limit("+string(mwA[0])+","+string(mwA[1])+","+string(mwA[2])+")");
end
//---- create_list (Maxima) : variables emboîtées, chacune avec une liste ou deux bornes
mwclrec(mwE,mwS,mwN):={ local mwSp,mwV,mwR,mwT,mwK,mwX;
  if (mwN>=size(mwS)) { return [mwE]; }
  mwSp:=mwS[mwN];
  if (size(mwSp)==2) { mwV:=mwSp[1]; } else { mwV:=[]; for (mwK:=mwSp[1];mwK<=mwSp[2];mwK++) { mwV:=append(mwV,mwK); } }
  mwR:=[];
  for mwT in mwV do
    for mwX in mwclrec(subst(mwE,mwSp[0]=mwT),subst(mwS,mwSp[0]=mwT),mwN+1) do mwR:=append(mwR,mwX); od;
  od;
  return mwR;
}
//----
mwcreatelistL(mwA):={ local mwS,mwi;
  mwS:=[]; mwi:=1;
  while (mwi<size(mwA)) {
    if (mwi+1>=size(mwA)) { error("create_list : il manque la plage de la variable."); }
    if (type(mwA[mwi+1])==vector) { mwS:=append(mwS,[mwA[mwi],mwA[mwi+1]]); mwi:=mwi+2; }
    else { if (mwi+2>=size(mwA)) { error("create_list : il manque une borne."); }
           mwS:=append(mwS,[mwA[mwi],mwA[mwi+1],mwA[mwi+2]]); mwi:=mwi+3; }
  }
  return mwclrec(mwA[0],mwS,0);
}
//----
mwcreatelist:=proc() return mwcreatelistL(tail(args)); end
//---- creerliste (listes.mac) : aiguillage create_list / makelist selon le nombre de variables
mwcreerliste:=proc() local mwA,mwn,mwnb,mwi;
  mwA:=tail(args); mwn:=size(mwA); mwnb:=0; mwi:=1;
  while (mwi<mwn) {
    if (type(mwA[mwi])==identifier) {
      mwnb:=mwnb+1; mwi:=mwi+1;
      if (mwi<mwn and type(mwA[mwi])==vector) { mwi:=mwi+1; } else { mwi:=mwi+2; }
    } else { mwi:=mwi+1; }
  }
  if (mwnb>1) { return mwcreatelistL(mwA); }
  return mwmakelistL(mwA);
end
//---- vecteur (geometrie.mac) : matrice colonne
mwvecteur:=proc() local mwA;
  mwA:=tail(args);
  if (size(mwA)==2 and type(mwA[0])==vector and type(mwA[1])==vector) { return map(mwA[1]-mwA[0],mwt->[mwt]); }
  return map(mwA,mwt->[mwt]);
end
//---- simplifier_eq (geometrie.mac)
mwsimplifiereq(mwe):={ local mwx,mwv,mwc,mwc2,mwcy;
  if (type(mwe)==vector) { return map(mwe,mwsimplifiereq); }
  mwx:=numer(normal(left(mwe)-right(mwe)));
  for mwv in [x,y,z] do
    if (member(mwv,lname(mwx))>0) { mwc:=content(mwx,mwv); if (mwc!=0) { mwx:=normal(mwx/mwc); } }
  od;
  mwc2:=coeff(mwx,x,2); mwcy:=coeff(mwx,y,2);
  if (mwc2!=0 and mwc2==mwcy) { mwx:=mwx/mwc2; }
  return expand(mwx)=0;
}
//---- droite2D (geometrie.mac), cas géométriques
mwdroite2D(mwp,mwa):={ local mwu,mwv,mweq;
  if (type(mwa)==vector) {
    if (type(mwa[0])==vector) { mwu:=mwa[0][0]; mwv:=mwa[1][0]; } else { mwu:=mwa[0]-mwp[0]; mwv:=mwa[1]-mwp[1]; }
    mweq:=mwv*(x-mwp[0])-mwu*(y-mwp[1])=0;
  } else { mweq:=y-mwp[1]=mwa*(x-mwp[0]); }
  return mwsimplifiereq(mweq);
}
//---- droite3D (geometrie.mac), cas géométriques
mwdroite3D(mwp,mwa):={ local mwu,mwv,mww,mwe1,mwe2,mwe3,mwr;
  if (type(mwa)!=vector) { error("Argument invalide pour droite3D."); }
  if (type(mwa[0])==vector) { mwu:=mwa[0][0]; mwv:=mwa[1][0]; mww:=mwa[2][0]; }
  else { mwu:=mwa[0]-mwp[0]; mwv:=mwa[1]-mwp[1]; mww:=mwa[2]-mwp[2]; }
  mwe1:=mww*(y-mwp[1])-mwv*(z-mwp[2]);
  mwe2:=mwu*(z-mwp[2])-mww*(x-mwp[0]);
  mwe3:=mwv*(x-mwp[0])-mwu*(y-mwp[1]);
  if (mwu==0) { if (mwv==0) { mwr:=[mwe1=0,mwe2=0]; } else { mwr:=[mwe1=0,mwe3=0]; } } else { mwr:=[mwe2=0,mwe3=0]; }
  return mwsimplifiereq(mwr);
}
//---- résultant de deux polynômes par rapport à mwv (déterminant de Sylvester, même signe que Maxima)
mwresultant(mwp,mwq,mwv):={ local mwa1,mwb1,mwa2,mwb2;
  if (degree(mwp,mwv)==1 and degree(mwq,mwv)==1) {
    mwa1:=coeff(mwp,mwv,1); mwb1:=coeff(mwp,mwv,0); mwa2:=coeff(mwq,mwv,1); mwb2:=coeff(mwq,mwv,0);
    return expand(mwa1*mwb2-mwa2*mwb1);
  }
  return expand(resultant(mwp,mwq,mwv));
}
//---- eliminate (Maxima), une variable : même ordre de sortie que Maxima
mwelimun(mwL,mwv):={ local mwR,mwe,mwp,mwok;
  mwR:=[]; mwok:=0;
  for mwe in mwL do
    if (member(mwv,lname(mwe))==0) { mwR:=concat([mwe],mwR); }
    else { if (mwok==0) { mwp:=mwe; mwok:=1; } else { mwR:=concat([mwresultant(mwp,mwe,mwv)],mwR); } }
  od;
  return mwR;
}
//---- eliminate (Maxima) : liste d'équations, liste de variables
mweliminate(mwE,mwV):={ local mwL,mwe,mwv;
  mwL:=[]; for mwe in mwE do mwL:=append(mwL,expand(left(mwe)-right(mwe))); od;
  for mwv in mwV do mwL:=mwelimun(mwL,mwv); od;
  return mwL;
}
//---- point = liste de nombres ; vecteur = matrice colonne
mwestmat(mwa):={ return type(mwa)==vector and size(mwa)>0 and type(mwa[0])==vector; }
//----
mwestpoint(mwa):={ return type(mwa)==vector and not(mwestmat(mwa)); }
//---- droite2D, cas paramétrique
mwdroite2Dparam(mwex,mwey,mwt):={ local mwel;
  mwel:=mweliminate([x=mwex,y=mwey],[mwt]);
  if (size(mwel)>0) { return expand(mwel[0])=0; }
  return 0=0;
}
//---- droite3D, cas paramétrique
mwdroite3Dparam(mwex,mwey,mwez,mwt):={ local mwel,mwr,mwe;
  mwel:=mweliminate([x=mwex,y=mwey,z=mwez],[mwt]);
  mwr:=[]; for mwe in mwel do mwr:=append(mwr,expand(mwe)=0); od;
  return mwsimplifiereq(mwr);
}
//---- droite (geometrie.mac) : aiguillage
mwdroite:=proc() local mwA,mwp;
  mwA:=tail(args);
  if (size(mwA)<2) { error("droite : il faut au moins deux arguments."); }
  mwp:=mwA[0];
  if (type(mwp)!=vector) {
    if (size(mwA)==2) { return mwdroite2Dparam(mwA[0],mwA[1],t); }
    if (size(mwA)==4) { return mwdroite3Dparam(mwA[0],mwA[1],mwA[2],mwA[3]); }
    if (size(mwA)==3) {
      if (type(mwA[2])==identifier and mwA[2]!=t and member(mwA[2],lname([mwA[0],mwA[1]]))>0) { return mwdroite2Dparam(mwA[0],mwA[1],mwA[2]); }
      return mwdroite3Dparam(mwA[0],mwA[1],mwA[2],t);
    }
    error("Nombre d'arguments invalide pour des équations paramétriques.");
  }
  if (size(mwp)==2) { return mwdroite2D(mwp,mwA[1]); }
  if (size(mwp)==3) { return mwdroite3D(mwp,mwA[1]); }
  error("La dimension du premier point doit être 2 (plan) ou 3 (espace).");
end
//---- prodvect (geometrie.mac) : produit vectoriel de deux matrices colonnes
mwprodvect(mwu,mwv):={
  return [[mwu[1][0]*mwv[2][0]-mwu[2][0]*mwv[1][0]],[mwu[2][0]*mwv[0][0]-mwu[0][0]*mwv[2][0]],[mwu[0][0]*mwv[1][0]-mwu[1][0]*mwv[0][0]]];
}
//---- plan (geometrie.mac)
mwplan:=proc() local mwA,mwp,mwn,mwel,mwAB,mwAC;
  mwA:=tail(args);
  if (size(mwA)<2) { error("Nombre d'arguments invalide pour définir un plan."); }
  if (type(mwA[0])!=vector) {
    if (size(mwA)<3) { error("plan : il faut trois équations paramétriques."); }
    if (size(mwA)==5) { mwel:=mweliminate([x=mwA[0],y=mwA[1],z=mwA[2]],[mwA[3],mwA[4]]); }
    else { mwel:=mweliminate([x=mwA[0],y=mwA[1],z=mwA[2]],[t1,t2]); }
    if (size(mwel)>0) { return mwsimplifiereq(mwel[0]=0); }
    return mwsimplifiereq(0=0);
  }
  mwp:=mwA[0];
  if (size(mwA)==3) {
    if (mwestpoint(mwA[1]) and mwestpoint(mwA[2])) {
      mwAB:=[[mwA[1][0]-mwp[0]],[mwA[1][1]-mwp[1]],[mwA[1][2]-mwp[2]]];
      mwAC:=[[mwA[2][0]-mwp[0]],[mwA[2][1]-mwp[1]],[mwA[2][2]-mwp[2]]];
      mwn:=mwprodvect(mwAB,mwAC);
    } else { if (mwestmat(mwA[1]) and mwestmat(mwA[2])) { mwn:=mwprodvect(mwA[1],mwA[2]); }
             else { error("Pour 3 arguments géométriques, fournissez soit 3 points (listes), soit 1 point et 2 vecteurs (matrices)."); } }
  } else { if (size(mwA)==2) { mwn:=mwA[1]; } else { error("Nombre d'arguments invalide pour définir un plan."); } }
  if (normal(mwn[0][0])==0 and normal(mwn[1][0])==0 and normal(mwn[2][0])==0) {
    error("Erreur : Le vecteur normal est nul. Les points sont alignés, ou les vecteurs directeurs sont colinéaires.");
  }
  return mwsimplifiereq(mwn[0][0]*(x-mwp[0])+mwn[1][0]*(y-mwp[1])+mwn[2][0]*(z-mwp[2])=0);
end
//---- vecteur_nul_p (geometrie.mac)
mwvecteurnul(mwv):={ local mwe;
  for mwe in mwv do if (normal(mwe[0])!=0) { return 0; } od;
  return 1;
}
//---- testcolinearite (geometrie.mac), sur une liste de vecteurs : 1 = vrai, 0 = faux
mwcolineairesL(mwL):={ local mwu,mwok,mwv,mwdim,mww;
  if (size(mwL)<=1) { return 1; }
  mwok:=0;
  for mwv in mwL do if (mwok==0 and mwvecteurnul(mwv)==0) { mwu:=mwv; mwok:=1; } od;
  if (mwok==0) { return 1; }
  mwdim:=size(mwu);
  for mwv in mwL do
    if (mwdim==2) { if (normal(mwu[0][0]*mwv[1][0]-mwu[1][0]*mwv[0][0])!=0) { return 0; } }
    else { if (mwdim==3) { mww:=mwprodvect(mwu,mwv); if (normal(mww[0][0])!=0 or normal(mww[1][0])!=0 or normal(mww[2][0])!=0) { return 0; } }
           else { error("Les vecteurs doivent etre de dimension 2 ou 3."); } }
  od;
  return 1;
}
//---- testalignement (geometrie.mac)
mwtestalignement:=proc() local mwP,mwn,mwA,mwdim,mwvecs,mwu,mwok,mwV,mwa,mwb,mwc,mwn1,mwn2,mwi;
  mwP:=tail(args); mwn:=size(mwP);
  if (mwn<2) { error("Il faut au moins deux points pour tester l'alignement."); }
  mwA:=mwP[0]; mwdim:=size(mwA); mwvecs:=[];
  for (mwi:=1;mwi<mwn;mwi++) { mwvecs:=append(mwvecs,mwvecteur(mwA,mwP[mwi])); }
  if (mwcolineairesL(mwvecs)==0) { return ["_symbole","faux"]; }
  mwok:=0;
  for mwV in mwvecs do if (mwok==0 and mwvecteurnul(mwV)==0) { mwu:=mwV; mwok:=1; } od;
  if (mwok==0) { error("Des points tous confondus ne permettent pas de definir une droite unique."); }
  if (mwdim==2) { return mwdroite2D(mwA,mwu); }
  if (mwdim==3) {
    mwa:=mwu[0][0]; mwb:=mwu[1][0]; mwc:=mwu[2][0];
    if (mwa!=0 or mwb!=0) { mwn1:=[[-mwb],[mwa],[0]]; mwn2:=[[-mwa*mwc],[-mwb*mwc],[mwa^2+mwb^2]]; }
    else { mwn1:=[[1],[0],[0]]; mwn2:=[[0],[1],[0]]; }
    return [mwplan(mwA,mwn1),mwplan(mwA,mwn2)];
  }
  error("Les points doivent etre de dimension 2 ou 3.");
end
//==== GÉOMÉTRIE (geometrie.mac) ====
//---- outils : équation ? expression lhs-rhs, variables x,y(,z)
mwesteq(mwe):={ return type(mwe)==expression and string(sommet(mwe))=="'='"; }
//----
mwexpr(mwe):={ if (mwesteq(mwe)) { return left(mwe)-right(mwe); } return mwe; }
//----
mwvarsde(mwe):={ if (member(z,lname(mwe))>0) { return [x,y,z]; } return [x,y]; }
//---- liste de deux équations (droite de l'espace)
mwestdroite3D(mwa):={ return type(mwa)==vector and size(mwa)==2 and mwesteq(mwa[0]); }
//---- linsolve (Maxima) : valeurs des variables, [] si pas de solution
mwlinsolve(mwE,mwV):={ local mwL,mwe;
  mwL:=[]; for mwe in mwE do mwL:=append(mwL,mwexpr(mwe)); od;
  return linsolve(mwL,mwV);
}
//---- solution complète (aucune variable libre) ?
mwsolcomplete(mwS,mwV):={ local mwv;
  if (size(mwS)!=size(mwV)) { return 0; }
  for mwv in mwV do if (member(mwv,lname(mwS))>0) { return 0; } od;
  return 1;
}
//---- atan2 (Maxima) pour y >= 0
mwatan2(mwy,mwx):={ local mwe;
  if (mwx==0) { return pi/2; }
  mwe:=evalf(mwx);
  if (type(mwe)==real or type(mwe)==integer or type(mwe)==rational) {
    if (mwe>0) { return atan(normal(mwy/mwx)); }
    if (mwe<0) { return pi+atan(normal(mwy/mwx)); }
  }
  return atan(normal(mwy/mwx));
}
//---- acos écrit comme Maxima : acos(-u) = pi - acos(u)
mwacos(mwu):={ local mwe; mwe:=evalf(mwu); if ((type(mwe)==real or type(mwe)==integer or type(mwe)==rational) and mwe<0) { return pi-acos(normal(-mwu)); } return acos(mwu); }
//---- norme (geometrie.mac)
mwnorme(mwv):={ local mwe,mws; mws:=0; for mwe in mwv do mws:=mws+mwe[0]^2; od; return sqrt(mws); }
//---- prodscal (geometrie.mac)
mwprodscal(mwu,mwv):={ local mwi,mws; mws:=0; for (mwi:=0;mwi<size(mwu);mwi++) { mws:=mws+mwu[mwi][0]*mwv[mwi][0]; } return mws; }
//---- milieu (geometrie.mac)
mwmilieu(mwp,mwq):={ return normal((mwp+mwq)/2); }
//---- vecteurnormal (geometrie.mac)
mwvecteurnormal:=proc() local mwA,mweq,mwvars,mwex,mwr,mwv;
  mwA:=tail(args); mweq:=mwA[0];
  if (size(mwA)>=2) { mwvars:=mwA[1]; } else { mwvars:=mwvarsde(mweq); }
  mwex:=mwexpr(mweq);
  mwr:=[]; for mwv in mwvars do mwr:=append(mwr,[coeff(mwex,mwv,1)]); od;
  return mwr;
end
//---- simplifier_vecteur (geometrie.mac)
mwsimplifiervecteur(mwv):={ local mwg,mwp,mwe,mwr;
  mwg:=0; mwp:=0;
  for mwe in mwv do
    if (type(mwe[0])==integer and mwe[0]!=0) { if (mwg==0) { mwg:=abs(mwe[0]); } else { mwg:=gcd(mwg,abs(mwe[0])); } }
    if (mwp==0 and mwe[0]!=0) { mwp:=mwe[0]; }
  od;
  if (mwg==0) { mwg:=1; }
  if ((type(mwp)==integer or type(mwp)==rational) and mwp<0) { mwg:=-mwg; }
  mwr:=[]; for mwe in mwv do mwr:=append(mwr,[normal(mwe[0]/mwg)]); od;
  return mwr;
}
//---- vd_parametrique (geometrie.mac, 18/12/2026) : [x=x0+a*t, y=y0+b*t (, z=z0+c*t)] est-elle une representation parametrique ?
mwvdparam(mwe):={ local mwi,mwr,mwl;
  if (type(mwe)!=vector or (size(mwe)!=2 and size(mwe)!=3)) { return false; }
  for (mwi:=0;mwi<size(mwe);mwi++) {
    if (not(mwesteq(mwe[mwi]))) { return false; }
    if (string(left(mwe[mwi]))!=string([x,y,z][mwi])) { return false; }
  }
  mwr:=map(mwe,right); mwl:=lname(mwr);
  if (contains(mwl,x) or contains(mwl,y) or contains(mwl,z)) { return false; }
  return size(mwl)>0;
}
//---- vd_directeur (geometrie.mac) : vecteur directeur (a, b (, c)) lu sur la representation parametrique
mwvddirecteur:=proc() local mwA,mwe,mwvs,mwp,mwu,mwi,mwj,mwn,mwm,mwnb,mwk;
  mwA:=tail(args); mwe:=mwA[0]; mwvs:=lname(map(mwe,right));
  if (size(mwA)>=2 and type(mwA[1])==identifier) { mwp:=mwA[1]; }
  else { if (contains(mwvs,t)) { mwp:=t; } else { if (size(mwvs)==1) { mwp:=mwvs[0]; } else {
    mwm:=-1; mwnb:=0; mwk:=0;
    for (mwi:=0;mwi<size(mwvs);mwi++) {
      mwn:=0; for (mwj:=0;mwj<size(mwe);mwj++) { if (contains(lname(right(mwe[mwj])),mwvs[mwi])) { mwn:=mwn+1; } }
      if (mwn>mwm) { mwm:=mwn; mwnb:=1; mwk:=mwi; } else { if (mwn==mwm) { mwnb:=mwnb+1; } }
    }
    if (mwnb!=1) { error("vecteurdirecteur : preciser le parametre, par exemple vecteurdirecteur([x=1+2*s,y=a-s], s)"); }
    mwp:=mwvs[mwk];
  } } }
  mwu:=map(mwe,mwq->normal(diff(right(mwq),mwp)));
  if (contains(lname(mwu),mwp) or size(select(mwc->mwc!=0,mwu))==0) { error("vecteurdirecteur : ce n'est pas une representation parametrique de droite (x, y, z affines en le parametre)"); }
  return map(mwu,mwc->[mwc]);
end
//---- vecteurdirecteur (geometrie.mac)
mwvecteurdirecteur:=proc() local mwA,mwe1,mwe2,mwvars,mwn,mwn1,mwn2;
  mwA:=tail(args);
  if (mwvdparam(mwA[0])) { return mwvddirecteur(op(mwA)); }
  if (mwestdroite3D(mwA[0]) or (size(mwA)==2 and type(mwA[1])!=vector) or size(mwA)==3) {
    if (mwestdroite3D(mwA[0])) { mwe1:=mwA[0][0]; mwe2:=mwA[0][1]; if (size(mwA)>=2) { mwvars:=mwA[1]; } else { mwvars:=[x,y,z]; } }
    else { mwe1:=mwA[0]; mwe2:=mwA[1]; if (size(mwA)>=3) { mwvars:=mwA[2]; } else { mwvars:=[x,y,z]; } }
    mwn1:=mwvecteurnormal(mwe1,mwvars); mwn2:=mwvecteurnormal(mwe2,mwvars);
    return mwsimplifiervecteur(mwprodvect(mwn1,mwn2));
  }
  if (size(mwA)>=2) { mwvars:=mwA[1]; } else { mwvars:=[x,y]; }
  mwn:=mwvecteurnormal(mwA[0],mwvars);
  return mwsimplifiervecteur([[mwn[1][0]],[-mwn[0][0]]]);
end
//---- pente (geometrie.mac)
mwpente:=proc() local mwA,mweq,mwcx,mwcy;
  mwA:=tail(args);
  if (size(mwA)==2) {
    if (mwA[0][0]==mwA[1][0]) { return ["_symbole","infinie"]; }
    return normal((mwA[1][1]-mwA[0][1])/(mwA[1][0]-mwA[0][0]));
  }
  mweq:=expand(mwexpr(mwA[0]));
  mwcy:=coeff(mweq,y,1); mwcx:=coeff(mweq,x,1);
  if (mwcy==0) { return ["_symbole","infinie"]; }
  return normal(-mwcx/mwcy);
end
//---- pointsur (geometrie.mac)
mwpointsur:=proc() local mwA,mwn,mwvars,mweqs,mwex,mwe,mwv,mwS,mwP,mwi,mwok;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn==0) { error("pointsur : il faut au moins une équation."); }
  mwok:=0;
  if (type(mwA[mwn-1])==vector and size(mwA[mwn-1])>0) {
    mwok:=1; for mwv in mwA[mwn-1] do if (type(mwv)!=identifier) { mwok:=0; } od;
  }
  if (mwok==1) { mwvars:=mwA[mwn-1]; mweqs:=mwA[0..mwn-2]; if (mwn==2) { mweqs:=[mwA[0]]; } }
  else { mweqs:=mwA; if (member(z,lname(mwA))>0) { mwvars:=[x,y,z]; } else { mwvars:=[x,y]; } }
  if (size(mweqs)==1 and type(mweqs[0])==vector) { mweqs:=mweqs[0]; }
  mwex:=[]; for mwe in mweqs do mwex:=append(mwex,expand(mwexpr(mwe))); od;
  for mwe in mwex do for mwv in mwvars do
    if (degree(mwe,mwv)>1) { error("pointsur : les équations doivent être du premier degré."); }
  od; od;
  mwS:=linsolve(mwex,mwvars);
  if (size(mwS)==0) { error("pointsur : aucun point, le système est incompatible."); }
  mwP:=mwS;
  for mwv in mwvars do if (member(mwv,lname(mwP))>0) { mwP:=subst(mwP,mwv=0); } od;
  return normal(mwP);
end
//---- projeteorthogonal (geometrie.mac)
mwprojeteorthogonal:=proc() local mwA,mwn,mwM,mwm,mwe1,mwe2,mwvars,mwd3,mwP,mww,mwk;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn<2) { error("Pas assez d'arguments."); }
  mwM:=mwA[0]; mwm:=size(mwM); mwd3:=0;
  if (type(mwA[1])==vector) {
    mwe1:=mwA[1][0]; if (size(mwA[1])==2) { mwe2:=mwA[1][1]; mwd3:=1; }
    if (mwn==3) { mwvars:=mwA[2]; } else { if (mwm==2) { mwvars:=[x,y]; } else { mwvars:=[x,y,z]; } }
  } else {
    mwe1:=mwA[1];
    if (mwm==2) { if (mwn==3) { mwvars:=mwA[2]; } else { mwvars:=[x,y]; } }
    else { mwvars:=[x,y,z];
      if (mwn==3) { if (type(mwA[2])==vector) { mwvars:=mwA[2]; } else { mwe2:=mwA[2]; mwd3:=1; } }
      if (mwn==4) { mwe2:=mwA[2]; mwd3:=1; mwvars:=mwA[3]; } }
  }
  if (mwm==2) {
    mwP:=mwpointsur(mwe1,mwvars); mww:=mwvecteurdirecteur(mwe1,mwvars);
    mwk:=mwprodscal(mwvecteur(mwP,mwM),mww)/mwprodscal(mww,mww);
    return normal(mwP+mwk*[mww[0][0],mww[1][0]]);
  }
  if (mwd3==1) {
    mwP:=mwpointsur(mwe1,mwe2,mwvars); mww:=mwvecteurdirecteur(mwe1,mwe2,mwvars);
    mwk:=mwprodscal(mwvecteur(mwP,mwM),mww)/mwprodscal(mww,mww);
    return normal(mwP+mwk*[mww[0][0],mww[1][0],mww[2][0]]);
  }
  mwP:=mwpointsur(mwe1,mwvars); mww:=mwvecteurnormal(mwe1,mwvars);
  mwk:=mwprodscal(mwvecteur(mwP,mwM),mww)/mwprodscal(mww,mww);
  return normal(mwM-mwk*[mww[0][0],mww[1][0],mww[2][0]]);
end
//---- distance (geometrie.mac)
mwdistance:=proc() local mwA,mwM,mwO,mwH,mwi,mws;
  mwA:=tail(args);
  if (size(mwA)<2) { error("Il faut au moins un point et un objet géométrique."); }
  mwM:=mwA[0]; mwO:=mwA[1];
  if (type(mwO)==vector and (size(mwO)==0 or not(mwesteq(mwO[0])))) {
    if (size(mwM)!=size(mwO)) { error("Les deux points doivent être de même dimension."); }
    mwH:=mwO;
  } else { mwH:=mwprojeteorthogonal(op(mwA)); }
  mws:=0; for (mwi:=0;mwi<size(mwM);mwi++) { mws:=mws+(mwM[mwi]-mwH[mwi])^2; }
  return sqrt(normal(expand(mws)));
end
//---- barycentre (geometrie.mac)
mwbarycentre:=proc() local mwA,mwP,mwC,mwS,mwT,mwi;
  mwA:=tail(args); mwP:=mwA[0]; mwC:=mwA[1];
  mwS:=0*mwP[0]; mwT:=0;
  for (mwi:=0;mwi<size(mwP);mwi++) { mwS:=mwS+mwC[mwi]*mwP[mwi]; mwT:=mwT+mwC[mwi]; }
  if (normal(mwT)==0) { return ["_symbole","impossible"]; }
  return normal(mwS/mwT);
end
//---- centregravite (geometrie.mac), alias isobarycentre
mwcentregravite:=proc() local mwA,mwL,mwS,mwp;
  mwA:=tail(args);
  if (size(mwA)==0) { error("centregravite : il faut au moins un point."); }
  if (size(mwA)==1 and type(mwA[0])==vector and size(mwA[0])>0 and type(mwA[0][0])==vector) { mwL:=mwA[0]; } else { mwL:=mwA; }
  mwS:=0*mwL[0]; for mwp in mwL do mwS:=mwS+mwp; od;
  return normal(mwS/size(mwL));
end
//---- angle (geometrie.mac) : [valeur principale, par arctangente]
mwangletype(mwo,mwdim,mwvars):={
  if (mwestmat(mwo)) { return ["vecteur",mwo]; }
  if (mwestdroite3D(mwo)) { return ["droite",mwvecteurdirecteur(mwo[0],mwo[1],mwvars)]; }
  if (mwesteq(mwo)) {
    if (mwdim==3) { return ["plan",mwvecteurnormal(mwo,mwvars)]; }
    return ["droite",mwvecteurdirecteur(mwo,mwvars)];
  }
  error("Format d'objet non reconnu.");
}
//----
mwangle:=proc() local mwA,mwv1,mwv2,mwd,mwN1,mwN2,mwq,mwr,mwdim,mwvars,mwt1,mwt2;
  mwA:=tail(args);
  if (size(mwA)==3) {
    if (mwestpoint(mwA[0]) and mwestpoint(mwA[1]) and mwestpoint(mwA[2])) {
      mwv1:=mwvecteur(mwA[1],mwA[0]); mwv2:=mwvecteur(mwA[1],mwA[2]);
      mwd:=mwprodscal(mwv1,mwv2); mwN1:=mwprodscal(mwv1,mwv1); mwN2:=mwprodscal(mwv2,mwv2);
      return [mwacos(normal(mwd/sqrt(mwN1*mwN2))),mwatan2(sqrt(normal(mwN1*mwN2-mwd^2)),mwd)];
    }
    error("Pour 3 arguments, ils doivent tous être des points (listes).");
  }
  if (size(mwA)!=2) { error("Le programme attend 2 ou 3 arguments."); }
  if (member(z,lname(mwA))>0) { mwdim:=3; mwvars:=[x,y,z]; } else { mwdim:=2; mwvars:=[x,y]; }
  mwr:=mwangletype(mwA[0],mwdim,mwvars); mwt1:=mwr[0]; mwv1:=mwr[1];
  mwr:=mwangletype(mwA[1],mwdim,mwvars); mwt2:=mwr[0]; mwv2:=mwr[1];
  mwd:=mwprodscal(mwv1,mwv2); mwN1:=mwprodscal(mwv1,mwv1); mwN2:=mwprodscal(mwv2,mwv2);
  mwq:=sqrt(normal(mwN1*mwN2-mwd^2));
  if (mwt1=="vecteur" and mwt2=="vecteur") { return [mwacos(normal(mwd/sqrt(mwN1*mwN2))),mwatan2(mwq,mwd)]; }
  if ((mwt1=="droite" and mwt2=="plan") or (mwt1=="plan" and mwt2=="droite")) {
    return [asin(normal(abs(mwd)/sqrt(mwN1*mwN2))),mwatan2(abs(mwd),mwq)];
  }
  return [acos(normal(abs(mwd)/sqrt(mwN1*mwN2))),mwatan2(mwq,abs(mwd))];
end
//---- perpendiculaire (geometrie.mac)
mwperpendiculaire:=proc() local mwA,mwd,mwpt,mwvars;
  mwA:=tail(args); mwd:=mwA[0]; mwpt:=mwA[1];
  if (size(mwA)>=3) { mwvars:=mwA[2]; } else { if (size(mwpt)==2) { mwvars:=[x,y]; } else { mwvars:=[x,y,z]; } }
  if (size(mwpt)==2) { return mwdroite2D(mwpt,mwvecteurnormal(mwd,mwvars)); }
  return mwplan(mwpt,mwvecteurdirecteur(mwd,mwvars));
end
//---- parallele (geometrie.mac)
mwparallele:=proc() local mwA,mwd,mwpt,mwvars;
  mwA:=tail(args); mwd:=mwA[0]; mwpt:=mwA[1];
  if (size(mwA)>=3) { mwvars:=mwA[2]; } else { if (size(mwpt)==2) { mwvars:=[x,y]; } else { mwvars:=[x,y,z]; } }
  if (size(mwpt)==2) { return mwdroite2D(mwpt,mwvecteurdirecteur(mwd,mwvars)); }
  if (not(mwestdroite3D(mwd))) { error("En 3D, la droite doit être une liste de deux équations [eq1, eq2]."); }
  return [mwplan(mwpt,mwvecteurnormal(mwd[0],mwvars)),mwplan(mwpt,mwvecteurnormal(mwd[1],mwvars))];
end
//---- mediatrice, planmediateur, droitemediane (geometrie.mac)
mwmediatrice(mwa,mwb):={ return mwperpendiculaire(mwdroite(mwa,mwb),mwmilieu(mwa,mwb)); }
//----
mwplanmediateur(mwa,mwb):={ return mwperpendiculaire(mwdroite(mwa,mwb),mwmilieu(mwa,mwb)); }
//----
mwdroitemediane(mwm,mwn,mwp):={ return mwdroite(mwn,mwmilieu(mwm,mwp)); }
//---- hauteur (geometrie.mac)
mwhauteur(mwm,mwn,mwp):={ local mwd;
  mwd:=mwperpendiculaire(mwdroite(mwm,mwp),mwn);
  if (size(mwm)==2) { return mwd; }
  return [mwd,mwplan(mwm,mwn,mwp)];
}
//---- orthocentre (geometrie.mac)
mworthocentre(mwp1,mwp2,mwp3):={ local mwH,mwe1,mwe2,mwe3,mwS;
  if (size(mwp1)!=size(mwp2) or size(mwp2)!=size(mwp3)) { error("Les points doivent avoir la même dimension."); }
  if (size(mwp1)==2) { mwH:=[mwhx,mwhy]; } else { mwH:=[mwhx,mwhy,mwhz]; }
  mwe1:=expand(mwprodscal(mwvecteur(mwp1,mwH),mwvecteur(mwp2,mwp3)));
  mwe2:=expand(mwprodscal(mwvecteur(mwp2,mwH),mwvecteur(mwp1,mwp3)));
  if (size(mwp1)==2) { mwS:=linsolve([mwe1,mwe2],mwH); }
  else { mwe3:=expand(mwprodscal(mwvecteur(mwp1,mwH),mwvecteurnormal(mwplan(mwp1,mwp2,mwp3),[x,y,z])));
         mwS:=linsolve([mwe1,mwe2,mwe3],mwH); }
  if (mwsolcomplete(mwS,mwH)==0) { error("Triangle dégénéré : les points sont alignés."); }
  return normal(mwS);
}
//---- centrecerclecirconscrit (geometrie.mac)
mwcentrecerclecirconscrit(mwa,mwb,mwc):={ local mwS,mwn;
  if (size(mwb)!=size(mwa) or size(mwc)!=size(mwa)) { return ["_symbole","erreur"]; }
  if (size(mwa)==2) {
    mwS:=mwlinsolve([mwmediatrice(mwa,mwb),mwmediatrice(mwb,mwc)],[x,y]);
    if (mwsolcomplete(mwS,[x,y])==0) { return ["_symbole","erreur"]; }
    return mwS;
  }
  if (size(mwa)==3) {
    mwn:=mwprodvect(mwvecteur(mwa,mwb),mwvecteur(mwa,mwc));
    if (normal(mwn[0][0])==0 and normal(mwn[1][0])==0 and normal(mwn[2][0])==0) { return ["_symbole","erreur"]; }
    mwS:=mwlinsolve([mwplanmediateur(mwa,mwb),mwplanmediateur(mwb,mwc),mwplan(mwa,mwn)],[x,y,z]);
    if (mwsolcomplete(mwS,[x,y,z])==0) { return ["_symbole","erreur"]; }
    return mwS;
  }
  return ["_symbole","erreur"];
}
//---- centrecercleinscrit (geometrie.mac)
mwcentrecercleinscrit(mwa,mwb,mwc):={ local mwla,mwlb,mwlc;
  if (size(mwa)!=size(mwb) or size(mwa)!=size(mwc)) { return ["_symbole","erreur"]; }
  mwla:=mwdistance(mwb,mwc); mwlb:=mwdistance(mwa,mwc); mwlc:=mwdistance(mwa,mwb);
  if (normal(mwla+mwlb+mwlc)==0) { return ["_symbole","erreur"]; }
  return mwbarycentre([mwa,mwb,mwc],[mwla,mwlb,mwlc]);
}
//---- point sur une droite de l'espace (geometrie.mac : point_sur_droite_3D)
mwpointsurdroite3D(mwd,mwvars):={ local mwS;
  mwS:=mwlinsolve(append(mwd,mwvars[2]=0),mwvars);
  if (size(mwS)==0 or member(mwvars[2],lname(mwS))>0) { mwS:=mwlinsolve(append(mwd,mwvars[1]=0),mwvars); }
  if (size(mwS)==0 or member(mwvars[1],lname(mwS))>0) { mwS:=mwlinsolve(append(mwd,mwvars[0]=0),mwvars); }
  return mwS;
}
//---- cercle (geometrie.mac)
mwcercle:=proc() local mwA,mwC,mwa2,mwvars,mwR2,mwn,mwP,mweqP,mwnP,mwnQ,mwu,mwpt,mwAC,mww,mwvC;
  mwA:=tail(args); mwC:=mwA[0];
  if (size(mwC)==2) {
    mwa2:=mwA[1]; if (size(mwA)>=3) { mwvars:=mwA[2]; } else { mwvars:=[x,y]; }
    if (mwestpoint(mwa2) and size(mwa2)==2) { mwR2:=(mwa2[0]-mwC[0])^2+(mwa2[1]-mwC[1])^2; }
    else { if (mwesteq(mwa2)) {
             mwn:=mwvecteurnormal(mwa2,mwvars);
             mwvC:=subst(mwexpr(mwa2),[mwvars[0],mwvars[1]],[mwC[0],mwC[1]]);
             mwR2:=mwvC^2/(mwn[0][0]^2+mwn[1][0]^2);
           } else { mwR2:=mwa2^2; } }
    return (mwvars[0]-mwC[0])^2+(mwvars[1]-mwC[1])^2=normal(mwR2);
  }
  if (size(mwC)==3) {
    if (size(mwA)<3) { return ["_symbole","erreur"]; }
    mwa2:=mwA[1]; mwP:=mwA[2]; if (size(mwA)>=4) { mwvars:=mwA[3]; } else { mwvars:=[x,y,z]; }
    if (not(mwesteq(mwP))) { return ["_symbole","erreur"]; }
    mweqP:=mwexpr(mwP);
    if (normal(subst(mweqP,mwvars,mwC))!=0) { return ["_symbole","erreur"]; }
    mwnP:=mwvecteurnormal(mwP,mwvars);
    if (mwestpoint(mwa2) and size(mwa2)==3) {
      if (normal(subst(mweqP,mwvars,mwa2))!=0) { return ["_symbole","erreur"]; }
      mwR2:=(mwa2[0]-mwC[0])^2+(mwa2[1]-mwC[1])^2+(mwa2[2]-mwC[2])^2;
    } else { if (mwestdroite3D(mwa2)) {
      mwu:=mwvecteurdirecteur(mwa2,mwvars);
      if (normal(mwprodscal(mwu,mwnP))!=0) { return ["_symbole","erreur"]; }
      mwpt:=mwpointsurdroite3D(mwa2,mwvars);
      if (normal(subst(mweqP,mwvars,mwpt))!=0) { return ["_symbole","erreur"]; }
      mwAC:=[[mwC[0]-mwpt[0]],[mwC[1]-mwpt[1]],[mwC[2]-mwpt[2]]];
      mww:=mwprodvect(mwAC,mwu);
      mwR2:=(mww[0][0]^2+mww[1][0]^2+mww[2][0]^2)/(mwu[0][0]^2+mwu[1][0]^2+mwu[2][0]^2);
    } else { if (mwesteq(mwa2)) {
      mwnQ:=mwvecteurnormal(mwa2,mwvars); mwu:=mwprodvect(mwnQ,mwnP);
      if (normal(mwu[0][0])==0 and normal(mwu[1][0])==0 and normal(mwu[2][0])==0) { return ["_symbole","erreur"]; }
      mwpt:=mwpointsurdroite3D([mwa2,mwP],mwvars);
      mwAC:=[[mwC[0]-mwpt[0]],[mwC[1]-mwpt[1]],[mwC[2]-mwpt[2]]];
      mww:=mwprodvect(mwAC,mwu);
      mwR2:=(mww[0][0]^2+mww[1][0]^2+mww[2][0]^2)/(mwu[0][0]^2+mwu[1][0]^2+mwu[2][0]^2);
    } else { mwR2:=mwa2^2; } } }
    return [(mwvars[0]-mwC[0])^2+(mwvars[1]-mwC[1])^2+(mwvars[2]-mwC[2])^2=normal(mwR2),mwP];
  }
  return ["_symbole","erreur"];
end
//---- sphere (geometrie.mac)
mwsphere:=proc() local mwA,mwn,mwC,mwa2,mwvars,mwR2,mwnv;
  mwA:=tail(args); mwn:=size(mwA); mwvars:=[x,y,z];
  if (mwn==4 and mwestpoint(mwA[0]) and size(mwA[0])==3 and mwestpoint(mwA[3]) and size(mwA[3])==3) {
    mwC:=mwcentresphere(mwA[0],mwA[1],mwA[2],mwA[3]);
    if (type(mwC[0])==string) { return mwC; }
    mwR2:=(mwA[0][0]-mwC[0])^2+(mwA[0][1]-mwC[1])^2+(mwA[0][2]-mwC[2])^2;
    return (x-mwC[0])^2+(y-mwC[1])^2+(z-mwC[2])^2=normal(mwR2);
  }
  if (mwn>=2) {
    mwC:=mwA[0];
    if (not(mwestpoint(mwC)) or size(mwC)!=3) { return ["_symbole","erreur"]; }
    mwa2:=mwA[1];
    if (mwn>=3 and type(mwA[2])==vector) { mwvars:=mwA[2]; }
    if (mwestpoint(mwa2) and size(mwa2)==3) {
      if (mwC==mwa2) { return ["_symbole","erreur"]; }
      mwR2:=(mwa2[0]-mwC[0])^2+(mwa2[1]-mwC[1])^2+(mwa2[2]-mwC[2])^2;
    } else { if (mwesteq(mwa2)) {
      mwnv:=mwvecteurnormal(mwa2,mwvars);
      mwR2:=subst(mwexpr(mwa2),mwvars,mwC)^2/(mwnv[0][0]^2+mwnv[1][0]^2+mwnv[2][0]^2);
    } else { mwR2:=mwa2^2; } }
    return (mwvars[0]-mwC[0])^2+(mwvars[1]-mwC[1])^2+(mwvars[2]-mwC[2])^2=normal(mwR2);
  }
  return ["_symbole","erreur"];
end
//---- sphère donnée par son équation : [centre, R²] ou [] (outil commun à centresphere et rayonsphere)
mwsphereeq(mweq):={ local mwE,mwax,mway,mwaz,mwS,mwR2;
  mwE:=expand(mwexpr(mweq));
  mwax:=coeff(mwE,x,2); mway:=coeff(mwE,y,2); mwaz:=coeff(mwE,z,2);
  if (mwax==0 or normal(mwax-mway)!=0 or normal(mway-mwaz)!=0) { return []; }
  if (normal(diff(diff(mwE,x),y))!=0 or normal(diff(diff(mwE,x),z))!=0 or normal(diff(diff(mwE,y),z))!=0) { return []; }
  mwS:=linsolve([diff(mwE,x),diff(mwE,y),diff(mwE,z)],[x,y,z]);
  if (mwsolcomplete(mwS,[x,y,z])==0) { return []; }
  mwR2:=normal(-subst(mwE,[x,y,z],mwS)/mwax);
  if (type(mwR2)==integer or type(mwR2)==rational) { if (mwR2<=0) { return []; } }
  return [mwS,mwR2];
}
//---- centresphere (geometrie.mac)
mwcentresphere:=proc() local mwA,mwS,mwr;
  mwA:=tail(args);
  if (size(mwA)==4) {
    mwS:=mwlinsolve([mwplanmediateur(mwA[0],mwA[1]),mwplanmediateur(mwA[1],mwA[2]),mwplanmediateur(mwA[2],mwA[3])],[x,y,z]);
    if (mwsolcomplete(mwS,[x,y,z])==0) { return ["_symbole","erreur"]; }
    return mwS;
  }
  if (size(mwA)==1) { mwr:=mwsphereeq(mwA[0]); if (size(mwr)==0) { return ["_symbole","erreur"]; } return mwr[0]; }
  return ["_symbole","erreur"];
end
//---- rayonsphere (geometrie.mac)
mwrayonsphere:=proc() local mwA,mwC,mwr;
  mwA:=tail(args);
  if (size(mwA)==4) {
    mwC:=mwcentresphere(op(mwA));
    if (type(mwC[0])==string) { return mwC; }
    return normal(mwdistance(mwA[0],mwC));
  }
  if (size(mwA)==1) { mwr:=mwsphereeq(mwA[0]); if (size(mwr)==0) { return ["_symbole","erreur"]; } return normal(sqrt(mwr[1])); }
  return ["_symbole","erreur"];
end
//---- plantangent (geometrie.mac)
mwplantangent:=proc() local mwA;
  mwA:=tail(args);
  if (size(mwA)<2) { return ["_symbole","erreur"]; }
  if (not(mwestpoint(mwA[0])) or not(mwestpoint(mwA[1])) or size(mwA[0])!=3 or size(mwA[1])!=3) { return ["_symbole","erreur"]; }
  if (mwA[0]==mwA[1]) { return ["_symbole","erreur"]; }
  return mwplan(mwA[1],mwvecteur(mwA[0],mwA[1]));
end
//---- cerclecirconscrit (geometrie.mac)
mwcerclecirconscrit(mwm,mwn,mwp):={ local mwC,mwd;
  mwC:=mwcentrecerclecirconscrit(mwm,mwn,mwp);
  if (type(mwC[0])==string) { return mwC; }
  mwd:=mwdistance(mwC,mwm);
  if (size(mwm)==2) { return mwcercle(mwC,mwd); }
  return [mwsphere(mwC,mwd),mwplan(mwm,mwn,mwp)];
}
//---- cercleinscrit (geometrie.mac)
mwcercleinscrit(mwa,mwb,mwc):={ local mwla,mwlb,mwlc,mws,mwaire,mwC;
  mwla:=mwdistance(mwb,mwc); mwlb:=mwdistance(mwa,mwc); mwlc:=mwdistance(mwa,mwb);
  mws:=(mwla+mwlb+mwlc)/2;
  mwaire:=sqrt(mws*(mws-mwla)*(mws-mwlb)*(mws-mwlc));
  if (normal(mwaire)==0) { error("Les points sont alignés"); }
  mwC:=mwcentrecercleinscrit(mwa,mwb,mwc);
  if (size(mwa)==2) { return mwcercle(mwC,mwaire/mws); }
  return [mwsphere(mwC,mwaire/mws),mwplan(mwa,mwb,mwc)];
}
//---- tangente (geometrie.mac)
mwtangente:=proc() local mwA,mwC,mwM,mwCM,mwP,mwvars,mweqP;
  mwA:=tail(args);
  if (size(mwA)<2) { return ["_texte","La fonction attend au moins deux points (C et M)."]; }
  mwC:=mwA[0]; mwM:=mwA[1];
  if (size(mwM)!=size(mwC)) { return ["_texte","Les points C et M doivent être de même dimension."]; }
  if (mwC==mwM) { return ["_texte","Le point M doit être distinct du centre C."]; }
  if (size(mwC)==2) { mwCM:=mwvecteur(mwC,mwM); return mwdroite2D(mwM,[[-mwCM[1][0]],[mwCM[0][0]]]); }
  if (size(mwC)==3) {
    if (size(mwA)<3) { return ["_texte","En 3D, la fonction attend le centre C, le point M et le plan P."]; }
    mwP:=mwA[2]; if (size(mwA)>=4) { mwvars:=mwA[3]; } else { mwvars:=[x,y,z]; }
    if (not(mwesteq(mwP))) { return ["_texte","Le troisieme argument doit être l'équation d'un plan."]; }
    mweqP:=mwexpr(mwP);
    if (normal(subst(mweqP,mwvars,mwC))!=0 or normal(subst(mweqP,mwvars,mwM))!=0) { return ["_texte","Les points ne sont pas dans le plan"]; }
    return [mwP,mwplan(mwM,mwvecteur(mwC,mwM))];
  }
  return ["_texte","Les points doivent être de dimension 2 ou 3."];
end
//---- testcolinearite (geometrie.mac)
mwtestcolinearite:=proc() if (mwcolineairesL(tail(args))==1) { return ["_symbole","vrai"]; } return ["_symbole","faux"]; end
//---- testconcourance (geometrie.mac)
mwtestconcourance:=proc() local mwA,mwE,mwvars,mwd,mwS,mwe;
  mwA:=tail(args);
  if (size(mwA)<2) { error("Il faut au moins deux droites pour tester la concourance."); }
  mwE:=[];
  if (mwestdroite3D(mwA[0])) {
    mwvars:=[x,y,z];
    for mwd in mwA do
      if (mwestdroite3D(mwd)) { mwE:=concat(mwE,mwd); }
      else { error("Toutes les droites doivent être de dimension 3 (listes de 2 équations)."); }
    od;
  } else {
    mwvars:=[x,y];
    for mwd in mwA do
      if (type(mwd)!=vector) { mwE:=append(mwE,mwd); }
      else { error("Toutes les droites doivent être de dimension 2 (équations simples)."); }
    od;
  }
  mwS:=mwlinsolve(mwE,mwvars);
  if (mwsolcomplete(mwS,mwvars)==0) { return ["_symbole","faux"]; }
  for mwe in mwE do if (normal(subst(mwexpr(mwe),mwvars,mwS))!=0) { return ["_symbole","faux"]; } od;
  return mwS;
end
//---- testcoplanarite (geometrie.mac)
mwtestcoplanarite:=proc() local mwP,mwA,mwvecs,mwp,mwV,mwu,mwv,mwn,mwi;
  mwP:=tail(args);
  if (size(mwP)<3) { error("Il faut au moins trois points pour tester la coplanarite."); }
  mwA:=mwP[0];
  for mwp in mwP do if (size(mwp)!=3) { error("Les points doivent être de dimension 3."); } od;
  mwvecs:=[]; for (mwi:=1;mwi<size(mwP);mwi++) { mwvecs:=append(mwvecs,[[mwP[mwi][0]-mwA[0]],[mwP[mwi][1]-mwA[1]],[mwP[mwi][2]-mwA[2]]]); }
  mwu:=0; mwv:=0;
  for mwV in mwvecs do
    if (mwvecteurnul(mwV)==0) {
      if (mwu==0) { mwu:=mwV; } else { if (mwv==0 and mwcolineairesL([mwu,mwV])==0) { mwv:=mwV; } }
    }
  od;
  if (mwv==0) { error("Des points alignés ou confondus ne permettent pas de définir un plan unique."); }
  mwn:=mwprodvect(mwu,mwv);
  for mwV in mwvecs do if (normal(mwprodscal(mwn,mwV))!=0) { return ["_symbole","faux"]; } od;
  return mwplan(mwA,mwn);
end
//---- testdroites (geometrie.mac) et ses outils point_sur_droite, point_appartient_droite_p
mwpointsurdroite(mwd):={ local mwS;
  if (mwestdroite3D(mwd)) { return mwpointsurdroite3D(mwd,[x,y,z]); }
  mwS:=mwlinsolve([mwd,y=0],[x,y]);
  if (size(mwS)==0 or member(y,lname(mwS))>0) { mwS:=mwlinsolve([mwd,x=0],[x,y]); }
  return mwS;
}
//----
mwappartient(mwp,mwd):={ local mwL,mwvars,mwe;
  if (mwestdroite3D(mwd)) { mwL:=mwd; mwvars:=[x,y,z]; } else { mwL:=[mwd]; mwvars:=[x,y]; }
  for mwe in mwL do if (normal(subst(mwexpr(mwe),mwvars,mwp))!=0) { return 0; } od;
  return 1;
}
//----
mwtestdroites(mwd1,mwd2):={ local mwv1,mwv2,mwu1,mwu2,mwpt;
  if (mwestdroite3D(mwd1)) { mwv1:=[x,y,z]; } else { mwv1:=[x,y]; }
  if (mwestdroite3D(mwd2)) { mwv2:=[x,y,z]; } else { mwv2:=[x,y]; }
  if (size(mwv1)!=size(mwv2)) { error("Les deux droites doivent etre de meme dimension (2D ou 3D)."); }
  mwu1:=mwvecteurdirecteur(mwd1,mwv1); mwu2:=mwvecteurdirecteur(mwd2,mwv2);
  if (mwcolineairesL([mwu1,mwu2])==1) {
    if (mwappartient(mwpointsurdroite(mwd1),mwd2)==1) { return ["_symbole","confondues"]; }
    return ["_symbole","paralleles"];
  }
  mwpt:=mwtestconcourance(mwd1,mwd2);
  if (type(mwpt[0])!=string) {
    if (normal(mwprodscal(mwu1,mwu2))==0) { return [mwpt,["_symbole","perpendiculaires"]]; }
    return [mwpt,["_symbole","secantes"]];
  }
  return ["_texte","non coplanaires"];
}
//==== CERCLES ET TRANSFORMATIONS (geometrie.mac) ====
//---- centrecercle (geometrie.mac) : cercle du plan, ou [sphère, plan] dans l'espace
mwcentrecercle(mweq):={ local mwE,mwax,mway,mwS,mwC,mwR2,mwE1,mwE2,mwSph,mwP,mwO,mwn,mwn2,mwv,mwR;
  if (type(mweq)!=vector) {
    mwE:=expand(mwexpr(mweq));
    mwax:=coeff(mwE,x,2); mway:=coeff(mwE,y,2);
    if (mwax==0 or normal(mwax-mway)!=0 or normal(diff(diff(mwE,x),y))!=0) { return ["_symbole","erreur"]; }
    mwS:=linsolve([diff(mwE,x),diff(mwE,y)],[x,y]);
    if (mwsolcomplete(mwS,[x,y])==0) { return ["_symbole","erreur"]; }
    mwR2:=normal(-subst(mwE,[x,y],mwS)/mwax);
    if (type(mwR2)!=identifier and size(lname(mwR2))==0 and mwR2<=0) { return ["_symbole","erreur"]; }
    return mwS;
  }
  if (size(mweq)!=2) { return ["_symbole","erreur"]; }
  mwE1:=expand(mwexpr(mweq[0]));
  if (coeff(mwE1,x,2)!=0 or coeff(mwE1,y,2)!=0 or coeff(mwE1,z,2)!=0) { mwSph:=mweq[0]; mwP:=mweq[1]; } else { mwSph:=mweq[1]; mwP:=mweq[0]; }
  mwO:=mwcentresphere(mwSph);
  if (type(mwO[0])==string) { return ["_symbole","erreur"]; }
  if (not(mwesteq(mwP))) { return ["_symbole","erreur"]; }
  mwE2:=mwexpr(mwP);
  mwn:=[diff(mwE2,x),diff(mwE2,y),diff(mwE2,z)];
  mwn2:=mwn[0]^2+mwn[1]^2+mwn[2]^2;
  if (normal(mwn2)==0) { return ["_symbole","erreur"]; }
  mwv:=subst(mwE2,[x,y,z],mwO);
  mwC:=normal(mwO-(mwv/mwn2)*mwn);
  mwR:=mwrayonsphere(mwSph);
  if (type(mwR)==vector) { return ["_symbole","erreur"]; }
  if (size(lname([mwR,mwv,mwn2]))==0 and normal(mwR^2-mwv^2/mwn2)<0) { return ["_symbole","erreur"]; }
  return mwC;
}
//---- rayoncercle (geometrie.mac)
mwrayoncercle(mweq):={ local mwC,mwS,mwE,mwA,mwR2;
  mwC:=mwcentrecercle(mweq);
  if (type(mwC[0])==string) { return mwC; }
  if (type(mweq)==vector) {
    if (coeff(expand(mwexpr(mweq[0])),x,2)!=0) { mwS:=mweq[0]; } else { mwS:=mweq[1]; }
    mwE:=expand(mwexpr(mwS));
  } else { mwE:=expand(mwexpr(mweq)); }
  mwA:=coeff(mwE,x,2);
  if (mwA==0) { return ["_symbole","erreur"]; }
  if (size(mwC)==2) { mwR2:=normal(-subst(mwE,[x,y],mwC)/mwA); } else { mwR2:=normal(-subst(mwE,[x,y,z],mwC)/mwA); }
  if (size(lname(mwR2))==0 and mwR2<=0) { return ["_symbole","erreur"]; }
  return normal(sqrt(mwR2));
}
//---- l'objet est-il un point (liste sans équation) ?
mwobjetpoint(mwo):={ return mwestpoint(mwo) and (size(mwo)==0 or not(mwesteq(mwo[0]))); }
//---- image d'une équation (ou d'une liste d'équations) par le changement de variables simultané [x,y(,z)] -> mwI
mwimageeq(mwo,mwV,mwI):={
  if (type(mwo)==vector) { return map(mwo,mwe->mwimageeq(mwe,mwV,mwI)); }
  return mwsimplifiereq(expand(subst(mwexpr(mwo),mwV,mwI))=0);
}
//---- symetriecentrale (geometrie.mac) : symetriecentrale(objet, centre)
mwsymetriecentrale(mwo,mwc):={ local mwd,mwV,mwI,mwk;
  mwd:=size(mwc);
  if (mwobjetpoint(mwo)) {
    if (size(mwo)!=mwd) { error("La dimension du point objet ne correspond pas à celle du centre."); }
    return normal(2*mwc-mwo);
  }
  if (mwd==2) { mwV:=[x,y]; } else { if (mwd==3) { mwV:=[x,y,z]; } else { error("Le centre doit être défini par 2 ou 3 coordonnées."); } }
  mwI:=[]; for (mwk:=0;mwk<mwd;mwk++) { mwI:=append(mwI,2*mwc[mwk]-mwV[mwk]); }
  return mwimageeq(mwo,mwV,mwI);
}
//---- symetrieorthogonale (geometrie.mac) : symetrieorthogonale(objet, axe) ; axe = droite ou plan
mwsymetrieorthogonale(mwo,mwaxe):={ local mwpt,mwva,mwvo,mwd,mwP,mwf,mwa,mwb,mwc,mwt,mwPs,mwf1,mwf2,mwn1,mwn2,mwu,mwH,mwV;
  mwpt:=mwobjetpoint(mwo);
  mwva:=lname(mwaxe);
  if (mwpt) { mwvo:=[]; } else { mwvo:=lname(mwo); }
  if (member(z,mwva)>0 or member(z,mwvo)>0 or (mwpt and size(mwo)==3) or type(mwaxe)==vector) { mwd:=3; } else { mwd:=2; }
  if (mwpt and size(mwo)!=mwd) { error("Incohérence : la dimension du point fourni ne correspond pas à l'axe."); }
  if (mwd==2) { mwV:=[x,y]; } else { mwV:=[x,y,z]; }
  if (mwpt) { mwP:=mwo; } else { mwP:=mwV; }
  if (type(mwaxe)!=vector) {
    mwf:=expand(mwexpr(mwaxe));
    mwa:=diff(mwf,x); mwb:=diff(mwf,y);
    if (mwd==2) {
      mwt:=-subst(mwf,[x,y],mwP)/(mwa^2+mwb^2);
      mwPs:=expand([mwP[0]+2*mwa*mwt,mwP[1]+2*mwb*mwt]);
    } else {
      mwc:=diff(mwf,z);
      mwt:=-subst(mwf,[x,y,z],mwP)/(mwa^2+mwb^2+mwc^2);
      mwPs:=expand([mwP[0]+2*mwa*mwt,mwP[1]+2*mwb*mwt,mwP[2]+2*mwc*mwt]);
    }
  } else {
    if (size(mwaxe)<2) { error("Une droite 3D doit être un système de 2 équations."); }
    mwf1:=expand(mwexpr(mwaxe[0])); mwf2:=expand(mwexpr(mwaxe[1]));
    mwn1:=[diff(mwf1,x),diff(mwf1,y),diff(mwf1,z)]; mwn2:=[diff(mwf2,x),diff(mwf2,y),diff(mwf2,z)];
    mwu:=cross(mwn1,mwn2);
    if (normal(mwu[0])==0 and normal(mwu[1])==0 and normal(mwu[2])==0) { error("Les équations de l'axe ne définissent pas une droite valide."); }
    mwH:=linsolve([subst(mwf1,[x,y,z],[mwhx,mwhy,mwhz]),subst(mwf2,[x,y,z],[mwhx,mwhy,mwhz]),mwu[0]*(mwhx-mwP[0])+mwu[1]*(mwhy-mwP[1])+mwu[2]*(mwhz-mwP[2])],[mwhx,mwhy,mwhz]);
    mwPs:=expand(2*mwH-mwP);
  }
  if (mwpt) { return mwPs; }
  return mwimageeq(mwo,mwV,mwPs);
}
//---- formecanonique_eq (geometrie.mac) : (x-a)^2+(y-b)^2(+(z-c)^2) = R^2
//---- cercle ou sphère : degré 2, mêmes coefficients devant x^2, y^2 (z^2), aucun terme croisé
mwformecercle(mwE,mwV):={ local mwH,mwi,mwj,mwx;
  for mwx in mwV do { if (normal(diff(mwE,mwx,3))!=0) { return false; } }
  mwH:=normal(hessian(mwE,mwV));
  for (mwi:=0;mwi<size(mwV);mwi++) { for (mwj:=0;mwj<size(mwV);mwj++) {
    if (mwi!=mwj and mwH[mwi][mwj]!=0) { return false; }
    if (mwi==mwj and normal(mwH[mwi][mwi]-mwH[0][0])!=0) { return false; } } }
  return true;
}
//---- formecanonique d'une équation (geometrie.mac, formecanonique_eq)
mwformecanoniqueeq(mweq):={ local mwE,mwV,mwA,mwa,mwb,mwc,mwC0,mwR2,mwG;
  mwE:=expand(mwexpr(mweq)); mwV:=[];
  if (member(x,lname(mwE))>0) { mwV:=append(mwV,x); }
  if (member(y,lname(mwE))>0) { mwV:=append(mwV,y); }
  if (member(z,lname(mwE))>0) { mwV:=append(mwV,z); }
  if (size(mwV)==0) { return ["_symbole","erreur"]; }
  // pas un cercle ni une sphère (coefficients des carrés différents, termes croisés) : réduction de Gauss,
  // somme de carrés plus une constante (équation : carrés = -constante) (30/11/2026)
  if (!mwformecercle(mwE,mwV)) {
    mwG:=mwgaussaffine0(mwE,mwV);
    if (size(mwG)==2) { return mwG; }
    if (type(mweq)==expression and sommet(mweq)=='=') { return mwG[0]=-mwG[1]; }
    return mwG[0]+mwG[1];
  }
  mwA:=coeff(mwE,mwV[0],2);
  if (mwA==0) { return ["_symbole","erreur"]; }
  mwE:=expand(mwE/mwA);
  mwa:=-coeff(mwE,x,1)/2; mwb:=-coeff(mwE,y,1)/2;
  if (member(z,mwV)>0) {
    mwc:=-coeff(mwE,z,1)/2; mwC0:=subst(mwE,[x,y,z],[0,0,0]);
    mwR2:=normal(mwa^2+mwb^2+mwc^2-mwC0);
    return (x-mwa)^2+(y-mwb)^2+(z-mwc)^2=mwR2;
  }
  mwC0:=subst(mwE,[x,y],[0,0]);
  mwR2:=normal(mwa^2+mwb^2-mwC0);
  return (x-mwa)^2+(y-mwb)^2=mwR2;
}
//---- formecanonique (geometrie.mac) ; [équation, plan] pour un cercle de l'espace
mwformecanonique(mweq):={ if (type(mweq)==vector) { return [mwformecanoniqueeq(mweq[0]),mweq[1]]; } return mwformecanoniqueeq(mweq); }
//==== NOMBRES RÉELS ET LISTES (nombres.mac, listes.mac) ====
//---- padic (nombres.mac) : partie entière puis n chiffres du développement en base p
mwpadic(mwq,mwp,mwn):={ local mwf,mwc,mwk;
  mwc:=[floor(mwq)]; mwf:=mwq-floor(mwq);
  for (mwk:=1;mwk<=mwn;mwk++) { mwf:=mwf*mwp; mwc:=append(mwc,floor(mwf)); mwf:=mwf-floor(mwf); }
  return mwc;
}
//---- sommeL, produitL (listes.mac)
mwsommeL(mwL):={ local mws,mwe; mws:=0; for mwe in mwL do mws:=mws+mwe; od; return mws; }
//----
mwproduitL(mwL):={ local mws,mwe; mws:=1; for mwe in mwL do mws:=mws*mwe; od; return mws; }
//==== ARITHMÉTIQUE (arithmetique.mac) ====
//---- matrice (liste de lignes de même longueur, au moins une ligne) ?
mwestmatrice(mwa):={ local mwr;
  if (type(mwa)!=vector or size(mwa)==0) { return false; }
  for mwr in mwa do if (type(mwr)!=vector or size(mwr)!=size(mwa[0])) { return false; } od;
  return true;
}
//---- résultat « ensemble » (Maxima) : ["_ensemble", éléments…], trié et dédoublonné à l'affichage
mwensemble(mwL):={ return concat(["_ensemble"],mwL); }
//---- diviseurs d'un polynôme (diviseurs_poly)
mwdiviseurspoly(mwp):={ local mwF,mwi,mwb,mwe,mwP,mwR,mwq,mwr,mwk;
  mwF:=factors(mwp); mwR:=[1];
  for (mwi:=0;mwi<size(mwF);mwi:=mwi+2) {
    mwb:=mwF[mwi]; mwe:=mwF[mwi+1];
    if (type(mwb)==integer) { mwP:=idivis(abs(mwb)); }
    else { mwP:=[]; for (mwk:=0;mwk<=mwe;mwk++) { mwP:=append(mwP,expand(mwb^mwk)); } }
    mwq:=[]; for mwr in mwR do for mwk in mwP do mwq:=append(mwq,expand(mwr*mwk)); od; od;
    mwR:=mwq;
  }
  return mwensemble(mwR);
}
//---- diviseurs (arithmetique.mac)
mwdiviseurs(mwx):={ local mwr;
  if (mwx==0) { return mwensemble([0]); }
  if (type(mwx)==integer) { return mwensemble(idivis(abs(mwx))); }
  if (mwestmatrice(mwx) and type(mwx[0][0])!=vector) {
    mwr:=[]; for mwe in mwx do mwr:=append(mwr,map(mwe,mwdiviseurs)); od;
    return concat(["_matrice"],mwr);
  }
  if (type(mwx)==vector) { return map(mwx,mwdiviseurs); }
  return mwdiviseurspoly(mwx);
}
//---- éléments d'un résultat « ensemble »
mwelements(mwe):={ return tail(mwe); }
//---- diviseurscommuns (arithmetique.mac) : intersection des ensembles de diviseurs
mwdiviseurscommuns:=proc() local mwA,mwL,mwC,mwD,mwe,mwf,mwok,mwr;
  mwA:=tail(args);
  if (size(mwA)==1 and type(mwA[0])==vector) { mwL:=mwA[0]; } else { mwL:=mwA; }
  mwC:=mwelements(mwdiviseurs(mwL[0]));
  for (mwe:=1;mwe<size(mwL);mwe++) {
    mwD:=mwelements(mwdiviseurs(mwL[mwe])); mwr:=[];
    for mwf in mwC do
      mwok:=0; for mwok2 in mwD do if (normal(mwf-mwok2)==0) { mwok:=1; } od;
      if (mwok==1) { mwr:=append(mwr,mwf); }
    od;
    mwC:=mwr;
  }
  return mwensemble(mwC);
end
//---- quotient et reste d'entiers ou de polynômes (divide de Maxima)
mwdivise(mwx,mwy,mwv):={ local mwL;
  if (type(mwx)==integer and type(mwy)==integer) { return [iquo(mwx,mwy),irem(mwx,mwy)]; }
  if (mwv==0) { mwL:=lname([mwx,mwy]); if (size(mwL)==0) { return [normal(mwx/mwy),0]; } mwv:=mwL[0]; }
  return [["_rat",normal(quo(mwx,mwy,mwv))],["_rat",normal(rem(mwx,mwy,mwv))]];
}
//---- application terme à terme sur des listes (commun à division, quotienteuclidien, resteeuclidien)
mwtermeaterme(mwa,mwb,mwv,mwk):={ local mwr,mwi;
  mwr:=[];
  if (type(mwa)==vector and type(mwb)==vector) { for (mwi:=0;mwi<size(mwa);mwi++) { mwr:=append(mwr,mwchoix(mwdivise(mwa[mwi],mwb[mwi],mwv),mwk)); } return mwr; }
  if (type(mwa)==vector) { for (mwi:=0;mwi<size(mwa);mwi++) { mwr:=append(mwr,mwchoix(mwdivise(mwa[mwi],mwb,mwv),mwk)); } return mwr; }
  if (type(mwb)==vector) { for (mwi:=0;mwi<size(mwb);mwi++) { mwr:=append(mwr,mwchoix(mwdivise(mwa,mwb[mwi],mwv),mwk)); } return mwr; }
  return mwchoix(mwdivise(mwa,mwb,mwv),mwk);
}
//---- mwk = 0 : [q, r] ; 1 : q ; 2 : r
mwchoix(mwqr,mwk):={ if (mwk==1) { return mwqr[0]; } if (mwk==2) { return mwqr[1]; } return mwqr; }
//---- division (arithmetique.mac) : [q, r], ou matrice colonne de [q, r] si l'un des arguments est une liste
mwdivision:=proc() local mwA,mwv,mwr;
  mwA:=tail(args); if (size(mwA)>2) { mwv:=mwA[2]; } else { mwv:=0; }
  mwr:=mwtermeaterme(mwA[0],mwA[1],mwv,0);
  if (type(mwA[0])==vector or type(mwA[1])==vector) { return concat(["_matrice"],map(mwr,mwt->[mwt])); }
  return mwr;
end
//---- quotienteuclidien, resteeuclidien (arithmetique.mac)
mwquotienteuclidien:=proc() local mwA,mwv; mwA:=tail(args); if (size(mwA)>2) { mwv:=mwA[2]; } else { mwv:=0; } return mwtermeaterme(mwA[0],mwA[1],mwv,1); end
//----
mwresteeuclidien:=proc() local mwA,mwv; mwA:=tail(args); if (size(mwA)>2) { mwv:=mwA[2]; } else { mwv:=0; } return mwtermeaterme(mwA[0],mwA[1],mwv,2); end
//---- premiers (arithmetique.mac) : nombres premiers entre a et b
mwpremiers(mwa,mwb):={ local mwr,mwk; mwr:=[]; for (mwk:=max(mwa,2);mwk<=mwb;mwk++) { if (isprime(mwk)) { mwr:=append(mwr,mwk); } } return mwr; }
//---- coprime (arithmetique.mac) : 1 si premiers entre eux deux à deux
mwcoprime:=proc() local mwL,mwi,mwj;
  mwL:=tail(args); if (type(mwL[0])==vector) { mwL:=mwL[0]; }
  for (mwi:=0;mwi<size(mwL)-1;mwi++) { for (mwj:=mwi+1;mwj<size(mwL);mwj++) { if (gcd(mwL[mwi],mwL[mwj])>1) { return 0; } } }
  return 1;
end
//---- diophlin (arithmetique.mac) : [x,y]=[x(t), y(t)], ou [] sans solution
mwdiophlin(mwa,mwb,mwc,mwt):={ local mwg,mwd;
  mwg:=mwgcdex(mwa,mwb); mwd:=mwg[2];
  if (irem(mwc,mwd)!=0) { return []; }
  return ["_diophlin",normal(mwg[0]*(mwc/mwd)+(mwb/mwd)*mwt),normal(mwg[1]*(mwc/mwd)-(mwa/mwd)*mwt)];
}
//---- trc (arithmetique.mac) : théorème des restes chinois
mwtrc(mwa,mwm):={ local mwn,mwM,mwx,mwi,mwMi,mwy;
  mwn:=size(mwa);
  if (mwn!=size(mwm)) { return ["_symbole","erreur"]; }
  if (mwcoprime(mwm)==0) { return ["_symbole","impossible"]; }
  mwM:=1; for (mwi:=0;mwi<mwn;mwi++) { mwM:=mwM*mwm[mwi]; }
  mwx:=0;
  for (mwi:=0;mwi<mwn;mwi++) { mwMi:=mwM/mwm[mwi]; mwy:=irem(iegcd(mwMi,mwm[mwi])[0],mwm[mwi]); mwx:=mwx+mwa[mwi]*mwMi*mwy; }
  return irem(irem(mwx,mwM)+mwM,mwM);
}
//==== Fonctions Maxima d'usage courant ====
//---- subst (Maxima) : subst([x=1,...], expr) ou subst(a, b, expr)
mwsubst:=proc() local mwA,mwr;
  mwA:=tail(args);
  // dérivée d'une fonction formelle : subst(x=1, P'(x)) donne P'(1) (mwsubstf, 24/11/2026)
  if (size(mwA)==3) { mwr:=subst(mwA[2],mwA[1]=mwA[0]); } else {
    if (type(mwA[0])!=vector and inString(string(mwA[1]),"diff")>=0) { mwr:=normal(mwsubstf(mwA[1],left(mwA[0]),right(mwA[0]))); } else { mwr:=normal(subst(mwA[1],mwA[0])); }
  }
  // intégrale non calculée (mwintegrale) : recalculée maintenant que la substitution est faite (n remplacé par 2…)
  if (inString(string(mwr),"mwintegrale")>=0 or inString(string(mwr),"mwdiffl")>=0) { mwr:=eval(mwr); }
  return mwr;
end
//---- solve (Maxima), alias resoudre : [x=a, x=b] ou [[x=..,y=..], ...]
mwsolve:=proc() local mwA,mwE,mwV,mwS,mws,mwr,mwl,mwi;
  mwA:=tail(args); mwE:=mwA[0];
  if (size(mwA)>1) { mwV:=mwA[1]; } else { mwV:=lname(mwE); if (size(mwV)==1) { mwV:=mwV[0]; } }
  if (type(mwV)==vector and size(mwV)==1) { mwV:=mwV[0]; if (type(mwE)==vector) { mwE:=mwE[0]; } }
  if (type(mwV)==vector) {
    if (type(mwE)!=vector) { mwE:=[mwE]; }
    mwS:=solve(mwE,mwV); mwr:=[];
    for mws in mwS do mwl:=[]; for (mwi:=0;mwi<size(mwV);mwi++) { mwl:=append(mwl,mwV[mwi]=mws[mwi]); } mwr:=append(mwr,mwl); od;
    return mwr;
  }
  mwS:=solve(mwE,mwV); mwr:=[];
  for mws in mwS do mwr:=append(mwr,mwV=mws); od;
  return mwr;
end
//---- linsolve (Maxima) : [x=.., y=..]
mwlinsolveM(mwE,mwV):={ local mwS,mwr,mwi;
  if (type(mwE)!=vector) { mwE:=[mwE]; }
  if (type(mwV)!=vector) { mwV:=[mwV]; }
  mwS:=mwlinsolve(mwE,mwV); mwr:=[];
  for (mwi:=0;mwi<size(mwS);mwi++) { mwr:=append(mwr,mwV[mwi]=mwS[mwi]); }
  return mwr;
}
//---- mise au propre d'un résultat purement numérique (ex. (sqrt(216/11))^2 -> 216/11)
mwfin(mwe):={
  if (type(mwe)==string) { return mwe; }
  if (type(mwe)==vector) { return map(mwe,mwfin); }
  if (size(lname(mwe))==0) {
    // nombre complexe : forme algébrique a + i b (normal écrirait (1+2*i)/(3-i))
    if (normal(im(mwe))!=0) { return normal(re(mwe))+i*normal(im(mwe)); }
    return normal(mwe);
  }
  return mwe;
}
//---- test d'égalité numérique (utilisé pour comparer un résultat à celui écrit dans la fiche)
mwproche(mwe):={ local mwL,mwv,mwr,mwk;
  mwL:=lname(mwe); mwr:=mwe; mwk:=0;
  for mwv in mwL do mwk:=mwk+1; mwr:=subst(mwr,mwv=0.3712+mwk/7.31); od;
  mwr:=evalf(mwr);
  // différence complexe (fonctions de nombres complexes) : on regarde son module
  if (type(mwr)==complex) { mwr:=abs(mwr); }
  if (type(mwr)!=real and type(mwr)!=integer and type(mwr)!=rational) { return 0; }
  if (abs(mwr)<1e-9) { return 1; }
  return 0;
}
//---- bezout (arithmetique.mac) : la mise en forme de la chaîne est faite par traduction.js
mwbezout:=proc() local mwA,mwr;
  mwA:=tail(args);
  if (size(mwA)<2) { error("bezout : il faut deux arguments."); }
  mwr:=mwgcdex(op(mwA));
  return ["_bezout",mwr[0],mwA[0],mwr[1],mwA[1],mwr[2]];
end
//---- PGCD (arithmetique.mac) : entiers ou polynômes, deux arguments ou plus
mwPGCD:=proc() local mwA,mwg,mwj;
  mwA:=tail(args);
  if (size(mwA)<2) { error("PGCD : il faut au moins deux arguments, par exemple PGCD(34,86)."); }
  mwg:=gcd(mwA[0],mwA[1]);
  for (mwj:=2;mwj<size(mwA);mwj++) { mwg:=gcd(mwg,mwA[mwj]); }
  return mwg;
end
//---- polynôme unitaire (coefficient dominant 1) ; une constante non nulle donne 1
mwunitaire(mwp,mwv):={ if (degree(mwp,mwv)<=0) { return 1; } return normal(mwp/lcoeff(mwp,mwv)); }
//---- diviseurs unitaires d'un polynôme à une variable, rangés par degré croissant
mwdivunitaires(mwp,mwv):={ local mwF,mwD,mwN,mwb,mwk,mwi,mwj,mwq;
  mwF:=factors(mwp); mwD:=[1];
  for (mwi:=0;mwi<size(mwF);mwi:=mwi+2) {
    mwb:=mwF[mwi]; mwk:=mwF[mwi+1];
    if (degree(mwb,mwv)>0) {
      mwb:=mwunitaire(mwb,mwv); mwN:=[];
      for mwq in mwD do for (mwj:=0;mwj<=mwk;mwj++) { mwN:=append(mwN,normal(mwq*mwb^mwj)); } od;
      mwD:=mwN;
    }
  }
  return sort(mwD,(mwa,mwc)->(degree(mwa,mwv)<degree(mwc,mwv)));
}
//---- probasbinomiale (lois.mac) sans option : la probabilité seule, P(X=k), cumul (X<=k), sup (X>=k), intervalle a, b ou [a,b]
mwprobasbinomiale:=proc() local mwA,mwn,mwp,mwa,mwb,mwi,mwo,mwj;
  mwA:=tail(args);
  if (size(mwA)<4) { error("probasbinomiale(X, n, p, k), par exemple probasbinomiale(X,8,1/3,5)"); }
  mwn:=mwA[1]; mwp:=mwA[2]; mwa:=mwA[3]; mwb:=mwA[3];
  if (type(mwa)==vector) { mwb:=mwa[1]; mwa:=mwa[0]; }
  for (mwi:=4;mwi<size(mwA);mwi++) {
    mwo:=mwA[mwi];
    if (mwo==cumul) { mwb:=mwa; mwa:=0; }
    else { if (mwo==sup) { mwb:=mwn; } else { if (type(mwo)==vector) { mwa:=mwo[0]; mwb:=mwo[1]; } else { mwb:=mwo; } } }
  }
  if (type(mwn)==integer and type(mwa)==integer and type(mwb)==integer) {
    mwa:=max(0,mwa); mwb:=min(mwn,mwb);
    mwo:=0;
    for (mwj:=mwa;mwj<=mwb;mwj++) { mwo:=mwo+comb(mwn,mwj)*mwp^mwj*(1-mwp)^(mwn-mwj); }
    // p en lettre : écriture gardée (somme de termes C(n,k) p^k (1-p)^(n-k)), sans développement
    if (size(lname(mwp))>0) { return mwo; }
    return normal(mwo);
  }
  // valeurs littérales : P(X=k) écrit avec les lettres (une somme reste non calculée)
  if (mwa==mwb) {
    // k entier et n en lettre : coefficient n(n-1).../k! (et non une écriture avec Gamma)
    if (type(mwa)==integer and mwa>=0) { mwo:=1; for (mwj:=0;mwj<mwa;mwj++) { mwo:=mwo*(mwn-mwj)/(mwj+1); } return factor(mwo)*mwp^mwa*(1-mwp)^(mwn-mwa); }
    return comb(mwn,mwa)*mwp^mwa*(1-mwp)^(mwn-mwa);
  }
  return expr("sum(comb("+string(mwn)+",mwjj)*("+string(mwp)+")^mwjj*(1-("+string(mwp)+"))^("+string(mwn)+"-mwjj),mwjj,"+string(mwa)+","+string(mwb)+")");
end
//---- substituer (polynomes.mac) : substitutions simultanées (x=a, y=b) ; une expression (x^2=t, a+b=c) est
//     remplacée comme ratsubst de Maxima (reste de la division par L-t), sinon remplacement littéral
mwratsubst(mwe,mwL,mwt):={ local mwv,mwx,mwN,mwD;
  if (type(mwe)==vector) { return map(mwe,mwy->mwratsubst(mwy,mwL,mwt)); }
  if (type(mwe)==expression and member(sommet(mwe),['=','<','>','<=','>='])>0) { return sommet(mwe)(mwratsubst(left(mwe),mwL,mwt),mwratsubst(right(mwe),mwL,mwt)); }
  mwv:=lname(mwL);
  if (size(mwv)==0) { return subst(mwe,mwL=mwt); }
  mwx:=mwv[0]; mwN:=numer(mwe); mwD:=denom(mwe);
  if (is_polynomial(mwL,mwx) and degree(mwL,mwx)>=1 and is_polynomial(mwN,mwx) and is_polynomial(mwD,mwx)) {
    return normal(rem(mwN,mwL-mwt,mwx)/rem(mwD,mwL-mwt,mwx));
  }
  return subst(mwe,mwL=mwt);
}
//----
mwsubstituer(mwe,mwS):={ local mwq,mwat;
  mwat:=[];
  for mwq in mwS do { if (type(left(mwq))==identifier) { mwat:=append(mwat,mwq); } }
  if (size(mwat)>0) { mwe:=subst(mwe,mwat); }
  for mwq in mwS do { if (type(left(mwq))!=identifier) { mwe:=mwratsubst(mwe,left(mwq),right(mwq)); } }
  return mwe;
}
//---- PPCM (arithmetique.mac) : p <- p*a/gcd(p,a) ; l'écriture « à la Maxima » est faite par traduction.js
mwPPCM:=proc() local mwA,mwP,mwG,mwk,mwg;
  mwA:=tail(args);
  if (size(mwA)<2) { error("PPCM : il faut au moins deux arguments, par exemple PPCM(12,10,15)."); }
  mwG:=[]; mwP:=mwA[0];
  for (mwk:=1;mwk<size(mwA);mwk++) { mwg:=gcd(mwP,mwA[mwk]); mwG:=append(mwG,mwg); mwP:=normal(mwP*mwA[mwk]/mwg); }
  return ["_ppcm",mwA,mwG];
end
//---- courbespe (analyse.mac) : spline d'Hermite ; la chaîne finale est écrite par traduction.js
mwcourbespe:=proc() local mwA,mwP,mwD,mwO,mwvar,mwdom,mwforme,mwn,mwi,mwj,mwo,mwpos,mwdl,mwT,mwxs,mwys,mwds,mwh,mwt,mwPe,mwres,mwc,mwok;
  mwA:=tail(args);
  if (size(mwA)<2) { error("courbespe : il faut au moins deux arguments (points, pentes)."); }
  mwP:=mwA[0]; mwD:=mwA[1];
  mwvar:=x; mwdom:="prolonge"; mwforme:="developpee";
  for (mwi:=2;mwi<size(mwA);mwi++) {
    mwO:=mwA[mwi];
    if (type(mwO)==identifier) { mwvar:=mwO; }
    else { if (type(mwO)==expression and string(sommet(mwO))=="'='") {
             if (string(left(mwO))=="domaine") { mwdom:=string(right(mwO)); }
             else { if (string(left(mwO))=="forme") { mwforme:=string(right(mwO)); }
                    else { error("courbespe : option inconnue : "+string(left(mwO))); } }
           } else { error("courbespe : argument optionnel non reconnu : "+string(mwO)); } }
  }
  if (mwdom!="prolonge" and mwdom!="restreint") { error("courbespe : domaine doit valoir prolonge ou restreint."); }
  if (mwforme!="developpee" and mwforme!="factorisee" and mwforme!="horner") { error("courbespe : forme doit valoir developpee, factorisee ou horner."); }
  if (mwforme=="horner") { error("courbespe : la forme horner n'est pas encore disponible dans cette aide."); }
  mwn:=size(mwP);
  if (mwn<2) { error("courbespe : il faut au moins deux points."); }
  for (mwi:=0;mwi<mwn;mwi++) { if (type(mwP[mwi])!=vector or size(mwP[mwi])!=2) { error("courbespe : chaque point doit être une liste [abscisse, ordonnée]."); } }
  mwdl:=[]; for (mwi:=0;mwi<mwn;mwi++) { mwdl:=append(mwdl,"auto"); }
  if (size(mwD)>0) {
    mwok:=1; for mwo in mwD do if (type(mwo)!=vector or size(mwo)!=2) { mwok:=0; } od;
    if (mwok==1) {
      for mwo in mwD do
        mwpos:=0;
        for (mwj:=0;mwj<mwn;mwj++) { if (mwP[mwj][0]==mwo[0]) { mwdl[mwj]:=mwo[1]; mwpos:=1; } }
        if (mwpos==0) { error("courbespe : aucun point n'a pour abscisse "+string(mwo[0])); }
      od;
    } else { if (size(mwD)==mwn) { mwdl:=mwD; }
             else { error("courbespe : donnez une pente par point, des couples [abscisse, pente], ou [] pour un calcul automatique."); } }
  }
  mwT:=[]; for (mwi:=0;mwi<mwn;mwi++) { mwT:=append(mwT,[mwP[mwi][0],mwP[mwi][1],mwdl[mwi]]); }
  mwT:=sort(mwT,(mwu,mww)->mwu[0]<mww[0]);
  mwxs:=[]; mwys:=[]; mwds:=[];
  for (mwi:=0;mwi<mwn;mwi++) { mwxs:=append(mwxs,mwT[mwi][0]); mwys:=append(mwys,mwT[mwi][1]); mwds:=append(mwds,mwT[mwi][2]); }
  for (mwi:=0;mwi<mwn-1;mwi++) { if (mwxs[mwi]==mwxs[mwi+1]) { error("courbespe : deux points ont la même abscisse : "+string(mwxs[mwi])); } }
  for (mwi:=0;mwi<mwn;mwi++) {
    if (mwds[mwi]=="auto") {
      if (mwi==0) { mwds[mwi]:=(mwys[1]-mwys[0])/(mwxs[1]-mwxs[0]); }
      else { if (mwi==mwn-1) { mwds[mwi]:=(mwys[mwn-1]-mwys[mwn-2])/(mwxs[mwn-1]-mwxs[mwn-2]); }
             else { mwds[mwi]:=(mwys[mwi+1]-mwys[mwi-1])/(mwxs[mwi+1]-mwxs[mwi-1]); } }
    }
  }
  mwres:=[];
  for (mwi:=0;mwi<mwn-1;mwi++) {
    mwh:=mwxs[mwi+1]-mwxs[mwi]; mwt:=(mwvar-mwxs[mwi])/mwh;
    mwPe:=expand(mwys[mwi]*(2*mwt^3-3*mwt^2+1)+mwh*mwds[mwi]*(mwt^3-2*mwt^2+mwt)+mwys[mwi+1]*(-2*mwt^3+3*mwt^2)+mwh*mwds[mwi+1]*(mwt^3-mwt^2));
    if (mwforme=="factorisee") { mwPe:=factor(mwPe); }
    if (mwdom=="restreint") {
      if (mwi==0) { mwc:=[string(mwvar)+" >= "+string(mwxs[0]),string(mwvar)+" <= "+string(mwxs[1])]; }
      else { mwc:=[string(mwvar)+" > "+string(mwxs[mwi]),string(mwvar)+" <= "+string(mwxs[mwi+1])]; }
    } else {
      if (mwn==2) { mwc:=[]; }
      else { if (mwi==0) { mwc:=[string(mwvar)+" <= "+string(mwxs[1])]; }
             else { if (mwi==mwn-2) { mwc:=[string(mwvar)+" > "+string(mwxs[mwi])]; }
                    else { mwc:=[string(mwvar)+" > "+string(mwxs[mwi]),string(mwvar)+" <= "+string(mwxs[mwi+1])]; } } }
    }
    mwres:=append(mwres,[mwc,mwPe]);
  }
  return ["_courbespe",mwres];
end
//---- al_matrice (Algebre_lineaire.mac) : matrice d'une application linéaire donnée par sa matrice ou par ses expressions
mwalmatrice(mwA):={ local mwE,mwV,mwM,mwi,mwj,mwl,mws;
  if (size(mwA)==0) { error("Il faut une matrice ou une application linéaire."); }
  if (type(mwA[0])==vector and size(mwA[0])>0 and type(mwA[0][0])==string) { return mwsanstag(mwA[0]); }
  if (type(mwA[0])==vector and size(mwA[0])>0 and type(mwA[0][0])==vector) { return mwA[0]; }
  mwE:=mwA[0]; if (type(mwE)!=vector) { mwE:=[mwE]; }
  if (size(mwA)>=2) { mwV:=mwA[1]; } else { mwV:=sort(lname(mwE)); }
  if (type(mwV)!=vector) { mwV:=[mwV]; }
  mwM:=[];
  for (mwi:=0;mwi<size(mwE);mwi++) {
    mwl:=[]; mws:=0;
    for (mwj:=0;mwj<size(mwV);mwj++) { mwl:=append(mwl,normal(diff(mwE[mwi],mwV[mwj]))); mws:=mws+mwl[mwj]*mwV[mwj]; }
    if (normal(mwE[mwi]-mws)!=0) { error("Ce n'est pas une application linéaire en "+string(mwV)); }
    for (mwj:=0;mwj<size(mwV);mwj++) { if (size(lname(mwl[mwj]) intersect mwV)>0) { error("Ce n'est pas une application linéaire en "+string(mwV)); } }
    mwM:=append(mwM,mwl);
  }
  return mwM;
}
//---- al_echelonnee (Algebre_lineaire.mac) : [forme échelonnée réduite, colonnes pivots] (Gauss-Jordan, comme dans Maxima)
mwechelonnee(mwM):={ local mwA,mwn,mwp,mwr,mwj,mwk,mwt,mwi,mwpiv;
  mwA:=mwM; mwn:=size(mwA); mwp:=size(mwA[0]); mwr:=0; mwpiv:=[];
  for (mwj:=0;mwj<mwp;mwj++) {
    if (mwr<mwn) {
      mwk:=mwr;
      while (mwk<mwn and normal(mwA[mwk][mwj])==0) { mwk:=mwk+1; }
      if (mwk<mwn) {
        if (mwk!=mwr) { mwt:=mwA[mwr]; mwA[mwr]:=mwA[mwk]; mwA[mwk]:=mwt; }
        mwt:=mwA[mwr][mwj];
        mwA[mwr]:=normal(mwA[mwr]/mwt);
        for (mwi:=0;mwi<mwn;mwi++) { if (mwi!=mwr and normal(mwA[mwi][mwj])!=0) { mwA[mwi]:=normal(mwA[mwi]-mwA[mwi][mwj]*mwA[mwr]); } }
        mwpiv:=append(mwpiv,mwj); mwr:=mwr+1;
      }
    }
  }
  return [mwA,mwpiv];
}
//---- formeechelonneereduite (Algebre_lineaire.mac) : la forme échelonnée réduite seule
mwformeechelonneereduite(mwM):={ return mwechelonnee(mwM)[0]; }
//---- vecteursimple (Algebre_lineaire.mac), pour un vecteur donné par la liste de ses coordonnées
mwsimplecol(mwL):={ local mwL0,mwR,mwd,mwg,mwe;
  mwL:=normal(mwL); mwL0:=[];
  for mwe in mwL do if (mwe!=0) { mwL0:=append(mwL0,mwe); } od;
  if (size(mwL0)==0) { return mwL; }
  mwR:=normal(mwL/mwL0[0]);
  for mwe in mwR do if (type(mwe)!=integer and type(mwe)!=rational) { return mwL; } od;
  mwd:=1; for mwe in mwR do mwd:=lcm(mwd,denom(mwe)); od;
  mwR:=mwR*mwd;
  mwg:=0; for mwe in mwR do mwg:=gcd(mwg,mwe); od;
  return mwR/abs(mwg);
}
//---- matrice dont les colonnes sont les listes de mwC
mwmatricecol(mwC):={ return tran(mwC); }
//---- noyau, ker (Algebre_lineaire.mac) : base du noyau par la méthode des variables libres
mwnoyau:=proc() local mwM,mwp,mwE,mwR,mwpiv,mwC,mwf,mwv,mwi;
  mwM:=mwalmatrice(tail(args)); mwp:=size(mwM[0]);
  mwE:=mwechelonnee(mwM); mwR:=mwE[0]; mwpiv:=mwE[1]; mwC:=[];
  for (mwf:=0;mwf<mwp;mwf++) {
    if (member(mwf,mwpiv)==0) {
      mwv:=[]; for (mwi:=0;mwi<mwp;mwi++) { mwv:=append(mwv,0); }
      mwv[mwf]:=1;
      for (mwi:=0;mwi<size(mwpiv);mwi++) { mwv[mwpiv[mwi]]:=-mwR[mwi][mwf]; }
      mwC:=append(mwC,mwsimplecol(mwv));
    }
  }
  if (size(mwC)==0) { mwv:=[]; for (mwi:=0;mwi<mwp;mwi++) { mwv:=append(mwv,0); } mwC:=[mwv]; }
  return mwmatricecol(mwC);
end
//---- numéro de la ligne Lk (oplignes, permutlignes) ; 0 si ce n'est pas un nom de ligne
mwnumligne(mwL):={ local mws,mwn;
  mws:=string(mwL);
  if (size(mws)<2 or mws[0]!="L") { return 0; }
  mwn:=expr(mid(mws,1));
  if (type(mwn)==integer and mwn>=1) { return mwn; }
  return 0;
}
//---- oplignes (Algebre_lineaire.mac) : Li <- combinaison des lignes, une ou plusieurs (simultanées)
mwoplignes(mwP,mwlig,mwcomb):={ local mwM,mwC,mwK,mwi,mwk,mwv,mwr,mwa,mwreste,mwN,mwvs,mwj;
  mwP:=mwsanstag(mwP);
  if (!mwestmatrice(mwP)) { return ["_texte","oplignes : le premier argument doit etre une matrice"]; }
  if (type(mwlig)==vector) { mwC:=mwlig; } else { mwC:=[mwlig]; }
  if (type(mwcomb)==vector) { mwK:=mwcomb; } else { mwK:=[mwcomb]; }
  if (size(mwC)!=size(mwK)) { return ["_texte","oplignes : il faut autant de lignes que de combinaisons"]; }
  for mwv in mwC do if (mwnumligne(mwv)==0 or mwnumligne(mwv)>size(mwP)) { return ["_texte","oplignes : "+string(mwv)+" n'est pas une ligne de la matrice"]; } od;
  mwN:=[];
  for (mwk:=0;mwk<size(mwK);mwk++) {
    mwvs:=[]; for mwv in lname(mwK[mwk]) do if (mwnumligne(mwv)>0) { mwvs:=append(mwvs,mwv); } od;
    if (size(mwvs)==0) { return ["_texte","oplignes : la combinaison doit contenir des lignes L1, L2..."]; }
    mwr:=[]; for (mwj:=0;mwj<size(mwP[0]);mwj++) { mwr:=append(mwr,0); }
    mwreste:=mwK[mwk];
    for mwv in mwvs do
      if (mwnumligne(mwv)>size(mwP)) { return ["_texte","oplignes : la matrice n'a pas de ligne "+string(mwv)]; }
      mwa:=normal(diff(mwK[mwk],mwv)); mwreste:=mwreste-mwa*mwv; mwr:=mwr+mwa*mwP[mwnumligne(mwv)-1];
    od;
    if (normal(mwreste)!=0) { return ["_texte","oplignes : la combinaison doit etre une combinaison lineaire des lignes"]; }
    mwN:=append(mwN,normal(mwr));
  }
  mwM:=mwP;
  for (mwk:=0;mwk<size(mwC);mwk++) { mwM[mwnumligne(mwC[mwk])-1]:=mwN[mwk]; }
  return mwM;
}
//---- permutlignes (Algebre_lineaire.mac)
mwpermutlignes(mwP,mwl1,mwl2):={ local mwM,mwi,mwj,mwt;
  mwM:=mwsanstag(mwP); mwi:=mwnumligne(mwl1)-1; mwj:=mwnumligne(mwl2)-1;
  mwt:=mwM[mwi]; mwM[mwi]:=mwM[mwj]; mwM[mwj]:=mwt;
  return mwM;
}
//---- mattransvection, matpermutation (Algebre_lineaire.mac) : l'opération appliquée à l'identité
mwordreel(mwn):={ mwn:=mwsanstag(mwn); if (mwestmatrice(mwn)) { return size(mwn); } return mwn; }
//---- (suite) mwmattransvection
mwmattransvection(mwn,mwlig,mwcomb):={ return mwoplignes(idn(mwordreel(mwn)),mwlig,mwcomb); }
//---- (suite) mwmatpermutation
mwmatpermutation(mwn,mwl1,mwl2):={ return mwpermutlignes(idn(mwordreel(mwn)),mwl1,mwl2); }
//---- polcarac (Algebre_lineaire.mac) : det(x.I - M), développé
// polcarac(M) : variable x par défaut (27/11/2026)
mwpolcarac:=proc() local mwA,mwM,mwx;
  mwA:=tail(args); mwM:=mwsanstag(mwA[0]);
  if (size(mwA)>=2) { mwx:=mwA[1]; } else { mwx:='x'; }
  return expand(det(mwx*idn(size(mwM))-mwM));
end
//---- valpropres (Algebre_lineaire.mac) : valeurs propres réelles, ou complexes avec l'option C
mwoptionC(mwo):={ return member(string(mwo),["C","c","complexe","complexes","CC"])!=0; }
//---- (suite) mwvpliste
mwvpliste(mwM,mwc):={ local mwP,mwS,mwR,mwz,mwy,mwd;
  mwM:=mwsanstag(mwM);
  if (!mwestmatrice(mwM) or size(mwM)!=size(mwM[0])) { return ["_texte","valpropres : la matrice doit etre carree"]; }
  mwP:=det(vpt__*idn(size(mwM))-mwM);
  if (mwc) { mwS:=csolve(mwP=0,vpt__); } else { mwS:=solve(mwP=0,vpt__); }
  mwR:=[];
  for mwz in mwS do
    mwz:=normal(mwz);
    mwd:=0; for mwy in mwR do if (normal(mwy-mwz)==0) { mwd:=1; } od;
    if (mwd==0) { mwR:=append(mwR,mwz); }
  od;
  // matrice à paramètre (valeurs propres avec des lettres) : pas de tri numérique
  for mwz in mwR do if (size(lname(mwz))>0) { return mwR; } od;
  return sort(mwR,(mwa,mwb)->when(abs(evalf(re(mwa)-re(mwb)))>1e-10,evalf(re(mwa))<evalf(re(mwb)),evalf(im(mwa))<evalf(im(mwb))));
}
//---- (suite) mwvalpropres
mwvalpropres:=proc() local mwA;
  mwA:=tail(args);
  if (size(mwA)==2) { return mwvpliste(mwA[0],mwoptionC(mwA[1])); }
  return mwvpliste(mwA[0],false);
end
//---- sousespacepropre (Algebre_lineaire.mac) : base du sous-espace propre, ou liste [valeur propre, base]
mwsepbase(mwM,mwv):={ local mwB; mwB:=mwnoyau(mwM-mwv*idn(size(mwM))); mwB:=map(mwB,mwl->map(mwl,mwt->when(type(evalf(mwt))==complex,normal(re(mwt))+normal(im(mwt))*sqrt(-1),mwt))); return concat(["_matrice"],mwB); }
//---- (suite) mwsousespacepropre
mwsousespacepropre:=proc() local mwA,mwM,mwL,mwv,mwR;
  mwA:=tail(args); mwM:=mwsanstag(mwA[0]);
  if (size(mwA)==2 and !mwoptionC(mwA[1]) and !member(string(mwA[1]),["R","r","reel","reels","RR"])) { return mwsepbase(mwM,mwA[1]); }
  mwL:=mwvpliste(mwM,size(mwA)==2 and mwoptionC(mwA[1]));
  mwR:=[]; for mwv in mwL do mwR:=append(mwR,[mwv,mwsepbase(mwM,mwv)]); od;
  return mwR;
end
//---- image (Algebre_lineaire.mac) : colonnes pivots de la matrice
mwimage:=proc() local mwM,mwpiv,mwC,mwj,mwi,mwc;
  mwM:=mwalmatrice(tail(args));
  mwpiv:=mwechelonnee(mwM)[1]; mwC:=[];
  for mwj in mwpiv do mwc:=[]; for (mwi:=0;mwi<size(mwM);mwi++) { mwc:=append(mwc,mwM[mwi][mwj]); } mwC:=append(mwC,mwsimplecol(mwc)); od;
  if (size(mwC)==0) { mwc:=[]; for (mwi:=0;mwi<size(mwM);mwi++) { mwc:=append(mwc,0); } mwC:=[mwc]; }
  return mwmatricecol(mwC);
end
//---- rang (Algebre_lineaire.mac)
mwrang:=proc() return rank(mwalmatrice(tail(args))); end
//---- famillelibre (Algebre_lineaire.mac) : vecteurs (colonnes) retenus un à un s'ils augmentent le rang = colonnes pivots
mwfamillelibre:=proc() local mwA,mwM,mwv,mwi,mwl,mwpiv,mwC,mwj,mwc;
  mwA:=tail(args);
  if (size(mwA)==0) { error("famillelibre : aucun argument"); }
  if (size(mwA)==1) { mwM:=mwA[0]; }
  else {
    for mwv in mwA do if (type(mwv)!=vector or size(mwv[0])!=1) { error("famillelibre : les vecteurs doivent être des matrices colonnes"); } od;
    for mwv in mwA do if (size(mwv)!=size(mwA[0])) { error("famillelibre : les vecteurs n'ont pas tous la même dimension"); } od;
    mwM:=[]; for (mwi:=0;mwi<size(mwA[0]);mwi++) { mwl:=[]; for mwv in mwA do mwl:=append(mwl,mwv[mwi][0]); od; mwM:=append(mwM,mwl); }
  }
  mwpiv:=mwechelonnee(mwM)[1];
  if (size(mwpiv)==0) { error("famillelibre : tous les vecteurs sont nuls"); }
  mwC:=[];
  for mwj in mwpiv do mwc:=[]; for (mwi:=0;mwi<size(mwM);mwi++) { mwc:=append(mwc,mwM[mwi][mwj]); } mwC:=append(mwC,mwc); od;
  return mwmatricecol(mwC);
end
//==== MATRICES ET ALGÈBRE LINÉAIRE (suite) ====
//---- matrice taguée ["_matrice", lignes…] (résultat d'une autre macro) -> simple liste de lignes
mwsanstag(mwM):={ if (type(mwM)==vector and size(mwM)>0 and type(mwM[0])==string and mwM[0]=="_matrice") { return tail(mwM); } return mwM; }
//---- affichage final en matrice (ajouté par traduction.js quand le calcul renvoie une matrice)
mwenmatrice(mwM):={ if (mwestmatrice(mwM) and type(mwM[0][0])!=vector) { return concat(["_matrice"],mwM); } return mwM; }
//---- matrix(…) écrit par l'utilisateur : matrice même si ses cases sont des listes ou des ensembles
mwenmatriceforcee(mwM):={ if (mwestmatrice(mwM)) { return concat(["_matrice"],mwM); } return mwM; }
//---- zeromatrix, addcol, addrow (Maxima)
mwzeromatrix(mwn,mwp):={ local mwr,mwi,mwl,mwj; mwr:=[]; for (mwi:=0;mwi<mwn;mwi++) { mwl:=[]; for (mwj:=0;mwj<mwp;mwj++) { mwl:=append(mwl,0); } mwr:=append(mwr,mwl); } return mwr; }
//----
mwaddcol:=proc() local mwA,mwM,mwN,mwi,mwr;
  mwA:=tail(args); mwM:=mwsanstag(mwA[0]);
  for mwN in tail(mwA) do mwN:=mwsanstag(mwN); mwr:=[]; for (mwi:=0;mwi<size(mwM);mwi++) { mwr:=append(mwr,concat(mwM[mwi],mwN[mwi])); } mwM:=mwr; od;
  return mwM;
end
//----
mwaddrow:=proc() local mwA,mwM,mwN,mwr;
  mwA:=tail(args); mwM:=mwsanstag(mwA[0]);
  // une ligne écrite comme une simple liste (addrow(M,[3,4])) est ajoutée telle quelle
  for mwN in tail(mwA) do mwN:=mwsanstag(mwN); if (size(mwN)>0 and type(mwN[0])!=vector) { mwN:=[mwN]; } for mwr in mwN do mwM:=append(mwM,mwr); od; od;
  return mwM;
end
//---- transpose (Maxima)
mwtranspose(mwM):={ local mwR,mwi,mwj,mwl;
  mwM:=mwsanstag(mwM);
  if (type(mwM)==vector and size(mwM)>0 and type(mwM[0])!=vector) { return map(mwM,mwt->[mwt]); }
  if (!mwestmatrice(mwM)) { return tran(mwM); }
  // échange case par case : les cases peuvent être des listes ou des ensembles
  mwR:=[]; for (mwj:=0;mwj<size(mwM[0]);mwj++) { mwl:=[]; for (mwi:=0;mwi<size(mwM);mwi++) { mwl:=append(mwl,mwM[mwi][mwj]); } mwR:=append(mwR,mwl); }
  return mwR;
}
//---- famille de vecteurs colonnes, ou une matrice -> matrice (liste de lignes) ; mwnom : nom de la macro pour les messages
mwfamille(mwA,mwnom):={ local mwv,mwM,mwi,mwl,mwB;
  if (size(mwA)==0) { error(mwnom+" : aucun argument"); }
  mwB:=[]; for mwv in mwA do mwB:=append(mwB,mwsanstag(mwv)); od;
  for mwv in mwB do if (!mwestmatrice(mwv)) { error(mwnom+" : une matrice ou des vecteurs colonnes sont attendus"); } od;
  if (size(mwB)==1) { return mwB[0]; }
  for mwv in mwB do if (size(mwv[0])!=1) { error(mwnom+" : les vecteurs doivent être des matrices colonnes"); } od;
  for mwv in mwB do if (size(mwv)!=size(mwB[0])) { error(mwnom+" : les vecteurs n'ont pas tous la même dimension"); } od;
  mwM:=[]; for (mwi:=0;mwi<size(mwB[0]);mwi++) { mwl:=[]; for mwv in mwB do mwl:=append(mwl,mwv[mwi][0]); od; mwM:=append(mwM,mwl); }
  return mwM;
}
//---- colonne d'indice mwj (0 = première) d'une matrice, sous forme de liste
mwcolonne(mwM,mwj):={ local mwr,mwi; mwr:=[]; for (mwi:=0;mwi<size(mwM);mwi++) { mwr:=append(mwr,mwM[mwi][mwj]); } return mwr; }
//---- vecteursimple (Algebre_lineaire.mac)
mwvecteursimple:=proc() local mwM,mwC,mwj;
  mwM:=mwfamille(tail(args),"vecteursimple"); mwC:=[];
  for (mwj:=0;mwj<size(mwM[0]);mwj++) { mwC:=append(mwC,mwsimplecol(mwcolonne(mwM,mwj))); }
  return tran(mwC);
end
//---- testliberte (Algebre_lineaire.mac) : vecteurs colonnes ou colonnes d'une matrice
mwtestliberte:=proc() local mwA,mwM;
  mwA:=tail(args);
  if (size(mwA)==0) { return ["_symbole","libre"]; }
  mwM:=mwfamille(mwA,"testliberte");
  if (rank(mwM)==size(mwM[0])) { return ["_symbole","libre"]; }
  return ["_symbole","liee"];
end
//---- completerbase (Algebre_lineaire.mac) : vecteurs de la base canonique ajoutés un à un s'ils augmentent le rang
mwcompleterbase:=proc() local mwM,mwm,mwn,mwB,mwr,mwi,mwe,mwT,mwk;
  mwM:=mwfamille(tail(args),"completerbase"); mwm:=size(mwM); mwn:=size(mwM[0]);
  if (rank(mwM)<mwn) { error("completerbase : la famille n'est pas libre"); }
  mwB:=mwM; mwr:=mwn;
  for (mwi:=0;mwi<mwm and mwr<mwm;mwi++) {
    mwe:=[]; for (mwk:=0;mwk<mwm;mwk++) { if (mwk==mwi) { mwe:=append(mwe,[1]); } else { mwe:=append(mwe,[0]); } }
    mwT:=mwaddcol(mwB,mwe);
    if (rank(mwT)>mwr) { mwB:=mwT; mwr:=mwr+1; }
  }
  return mwB;
end
//---- orthogonal (Algebre_lineaire.mac) : noyau de la matrice dont les LIGNES sont les vecteurs
mworthogonal:=proc() local mwM;
  mwM:=mwfamille(tail(args),"orthogonal");
  return mwnoyau(tran(mwM));
end
//---- produit scalaire de deux listes
mwpsl(mwu,mwv):={ local mws,mwi; mws:=0; for (mwi:=0;mwi<size(mwu);mwi++) { mws:=mws+mwu[mwi]*mwv[mwi]; } return mws; }
//---- orthonormaliser (Algebre_lineaire.mac) : Gram-Schmidt ; les vecteurs nuls (famille liée) sont écartés
mworthonormaliser:=proc() local mwM,mwp,mwes,mwj,mww,mwe,mwnw;
  mwM:=mwfamille(tail(args),"orthonormaliser"); mwp:=size(mwM[0]); mwes:=[];
  for (mwj:=0;mwj<mwp;mwj++) {
    mww:=mwcolonne(mwM,mwj);
    for mwe in mwes do mww:=mww-mwpsl(mwe,mww)*mwe; od;
    mww:=simplify(mww);
    mwnw:=simplify(sqrt(mwpsl(mww,mww)));
    if (normal(mwnw)!=0) { mwes:=append(mwes,simplify(mww/mwnw)); }
  }
  if (size(mwes)==0) { error("orthonormaliser : tous les vecteurs sont nuls"); }
  return tran(mwes);
end
//---- familleorthogonale (Algebre_lineaire.mac) : phrase de diagnostic
mwfamilleorthogonale:=proc() local mwM,mwp,mwG,mwi,mwj,mwd,mwn,mws,mwk,mwI;
  mwM:=mwfamille(tail(args),"familleorthogonale"); mwp:=size(mwM[0]);
  mwG:=simplify(tran(mwM)*mwM);
  mwd:=""; mwk:=0;
  for (mwi:=0;mwi<mwp-1;mwi++) { for (mwj:=mwi+1;mwj<mwp;mwj++) {
    if (normal(mwG[mwi][mwj])!=0) { if (mwk>0) { mwd:=mwd+", "; } mwd:=mwd+"v"+string(mwi+1)+".v"+string(mwj+1)+" = "+string(mwG[mwi][mwj]); mwk:=mwk+1; }
  } }
  mwn:=""; mwk:=0;
  for (mwi:=0;mwi<mwp;mwi++) { if (normal(mwG[mwi][mwi])==0) { if (mwk>0) { mwn:=mwn+", v"; } mwn:=mwn+string(mwi+1); mwk:=mwk+1; } }
  mwI:=1; for (mwi:=0;mwi<mwp;mwi++) { if (normal(mwG[mwi][mwi]-1)!=0) { mwI:=0; } }
  if (mwd!="") { mws:="La famille n'est pas orthogonale : "+mwd+"."; }
  else { if (mwI==1) { mws:="La famille est orthonormee."; }
  else { if (mwn!="") { mws:="La famille est orthogonale mais contient le vecteur nul (v"+mwn+")."; }
  else { mws:="La famille est orthogonale mais pas orthonormee."; } } }
  return ["_phrase",mws];
end
//---- matriceAL (Algebre_lineaire.mac) : matrice d'une application linéaire (relations, variables)
mwmatriceAL(mwE,mwV):={ local mwM,mwe,mwl,mwv;
  if (type(mwE)!=vector) { mwE:=[mwE]; }
  mwM:=[]; for mwe in mwE do mwl:=[]; for mwv in mwV do mwl:=append(mwl,coeff(expand(mwe),mwv,1)); od; mwM:=append(mwM,mwl); od;
  return mwM;
}
//---- ALmatrice (Algebre_lineaire.mac) : relations de l'application linéaire de matrice M
mwALmatrice(mwM,mwV):={ local mwr,mwl; mwM:=mwsanstag(mwM); mwr:=[]; for mwl in mwM do mwr:=append(mwr,mwpsl(mwl,mwV)); od; return mwr; }
//==== FORMES QUADRATIQUES (Algebre_lineaire.mac) ====
//---- fq_variables : x, y (, z) si ces lettres sont utilisées, sinon toutes les lettres dans l'ordre alphabétique
mwfqvars(mwq):={ local mwL; mwL:=lname(mwq);
  if (member(z,mwL)>0) { return [x,y,z]; }
  if (member(x,mwL)>0 or member(y,mwL)>0) { return [x,y]; }
  return sort(mwL);
}
//---- matrice symétrique A = (1/2) Hess(q) ; [] si ce n'est pas une forme quadratique
mwfqmatrice(mwq,mwV):={ local mwA,mws,mwi,mwj;
  mwA:=normal(hessian(mwq,mwV)/2);
  mws:=0; for (mwi:=0;mwi<size(mwV);mwi++) { for (mwj:=0;mwj<size(mwV);mwj++) { mws:=mws+mwA[mwi][mwj]*mwV[mwi]*mwV[mwj]; } }
  if (normal(expand(mwq-mws))!=0) { return []; }
  return mwA;
}
//---- matricequadratique (Algebre_lineaire.mac)
mwmatricequadratique:=proc() local mwA,mwq,mwV,mwM;
  mwA:=tail(args);
  if (size(mwA)<1 or size(mwA)>2) { error("matricequadratique(q) ou matricequadratique(q, variables)"); }
  mwq:=mwexpr(mwA[0]);
  if (size(mwA)==2) { mwV:=mwA[1]; } else { mwV:=mwfqvars(mwq); }
  mwM:=mwfqmatrice(mwq,mwV);
  if (size(mwM)==0) { return ["_texte","ce n'est pas une forme quadratique"]; }
  return mwM;
end
//---- formequadratique (Algebre_lineaire.mac) : q(X) = tX.A.X avec la partie symétrique de A
mwformequadratique:=proc() local mwA,mwM,mwn,mwV,mwi,mwj,mws;
  mwA:=tail(args);
  if (size(mwA)<1 or size(mwA)>2) { error("formequadratique(A) ou formequadratique(A, variables)"); }
  mwM:=mwsanstag(mwA[0]);
  if (!mwestmatrice(mwM) or size(mwM)!=size(mwM[0])) { error("formequadratique : matrice carrée attendue"); }
  mwn:=size(mwM);
  if (size(mwA)==2) { mwV:=mwA[1]; } else { if (mwn==2) { mwV:=[x,y]; } else { if (mwn==3) { mwV:=[x,y,z]; } else { mwV:=[]; for (mwi:=1;mwi<=mwn;mwi++) { mwV:=append(mwV,expr("x"+string(mwi))); } } } }
  if (size(mwV)!=mwn) { error("formequadratique : nombre de variables incorrect"); }
  mwM:=(mwM+tran(mwM))/2;
  mws:=0; for (mwi:=0;mwi<mwn;mwi++) { for (mwj:=0;mwj<mwn;mwj++) { mws:=mws+mwM[mwi][mwj]*mwV[mwi]*mwV[mwj]; } }
  return expand(mws);
end
//---- liste privée de ses éléments d'indices mwI
mwsauf(mwL,mwI):={ local mwr,mwk; mwr:=[]; for (mwk:=0;mwk<size(mwL);mwk++) { if (member(mwk,mwI)==0) { mwr:=append(mwr,mwL[mwk]); } } return mwr; }
//---- polynôme du second degré non homogène (fq_gaussaffine, 30/11/2026) : même algorithme, B, C, D contenant aussi
//     les termes de degré 1 ; il reste une constante (ou une partie affine) : [écriture, rang, signature]
mwgaussaffine(mwq,mwV):={ local mwG;
  mwG:=mwgaussaffine0(mwq,mwV);
  if (size(mwG)==2) { return mwG; }
  return [mwG[0]+mwG[1],mwG[2],mwG[3]];
}
//---- [somme de carrés, reste, rang, signature] (ou ["_texte", message])
mwgaussaffine0(mwq,mwV):={ local mwH,mwR,mwT,mwk,mwi,mwj,mwi2,mwj2,mwt,mwa,mwB,mwC,mwD,mwu,mwv,mws,mwp,mwn,mwsg,mwok,mwx,mwfin;
  mwH:=normal(hessian(mwq,mwV)/2);
  for mwx in mwV do { if (contains(lname(mwH),mwx)>0 or normal(diff(mwq,mwx,3))!=0) { return ["_texte","ce n'est ni une forme quadratique ni un polynome du second degre"]; } }
  mwR:=expand(mwq); mwT:=[]; mwfin:=0;
  while (size(mwV)>0 and mwfin==0) {
    mwH:=normal(hessian(mwR,mwV)/2); mwk:=size(mwV); mwt:=0;
    for (mwi2:=0;mwi2<mwk and mwt==0;mwi2++) { if (normal(mwH[mwi2][mwi2])!=0) { mwt:=1; mwi:=mwi2; } }
    if (mwt==1) {
      mwa:=mwH[mwi][mwi];
      mwB:=normal(coeff(mwR,mwV[mwi],1)); mwC:=normal(coeff(mwR,mwV[mwi],0));
      mwu:=normal(mwV[mwi]+mwB/(2*mwa));
      mwT:=append(mwT,[mwa,mwu]);
      mwR:=expand(normal(mwC-mwB^2/(4*mwa)));
      mwV:=mwsauf(mwV,[mwi]);
    } else {
      for (mwi2:=0;mwi2<mwk-1 and mwt==0;mwi2++) { for (mwj2:=mwi2+1;mwj2<mwk and mwt==0;mwj2++) { if (normal(mwH[mwi2][mwj2])!=0) { mwt:=1; mwi:=mwi2; mwj:=mwj2; } } }
      if (mwt==0) { mwfin:=1; } else {
        mwa:=2*mwH[mwi][mwj];
        mwB:=normal(coeff(coeff(mwR,mwV[mwi],1),mwV[mwj],0)); mwC:=normal(coeff(coeff(mwR,mwV[mwj],1),mwV[mwi],0));
        mwD:=normal(coeff(coeff(mwR,mwV[mwi],0),mwV[mwj],0));
        mwu:=normal(mwV[mwi]+mwC/mwa); mwv:=normal(mwV[mwj]+mwB/mwa);
        mwT:=append(mwT,[mwa/4,normal(mwu+mwv)]);
        mwT:=append(mwT,[-mwa/4,normal(mwu-mwv)]);
        mwR:=expand(normal(mwD-mwB*mwC/mwa));
        mwV:=mwsauf(mwV,[mwi,mwj]);
      }
    }
  }
  mws:=0; for mwt in mwT do mws:=mws+(mwt[0]/denom(mwt[1])^2)*numer(mwt[1])^2; od;
  if (normal(expand(mws+mwR-mwq))!=0) { error("reductiongauss : erreur de vérification"); }
  mwp:=0; mwn:=0; mwok:=1;
  for mwt in mwT do mwsg:=sign(mwt[0]); if (mwsg==1) { mwp:=mwp+1; } else { if (mwsg==-1) { mwn:=mwn+1; } else { mwok:=0; } } od;
  if (mwok==1) { return [mws,mwR,size(mwT),[mwp,mwn]]; }
  return [mws,mwR,size(mwT),["_texte","signature indeterminee (depend des parametres)"]];
}
//---- reductiongauss (Algebre_lineaire.mac) : [somme de carrés, rang, signature]
mwreductiongauss:=proc() local mwA,mwq,mwV,mwR,mwT,mwM,mwk,mwi,mwj,mwi2,mwj2,mwt,mwa,mwB,mwC,mwD,mwu,mwv,mwl,mws,mwp,mwn,mwsg,mwok;
  mwA:=tail(args);
  if (size(mwA)<1 or size(mwA)>2) { error("reductiongauss(q) ou reductiongauss(q, variables)"); }
  mwq:=mwexpr(mwA[0]);
  if (normal(mwq)==0) { return [0,0,[0,0]]; }
  if (size(mwA)==2) { mwV:=mwA[1]; } else { mwV:=mwfqvars(mwq); }
  // polynôme du second degré avec des termes de degré 1 et 0 : somme de carrés plus une constante (fq_gaussaffine)
  if (size(mwfqmatrice(mwq,mwV))==0) { return mwgaussaffine(mwq,mwV); }
  mwR:=expand(mwq); mwT:=[];
  while (normal(mwR)!=0) {
    mwM:=mwfqmatrice(mwR,mwV); mwk:=size(mwV);
    mwt:=0;
    for (mwi2:=0;mwi2<mwk and mwt==0;mwi2++) { if (normal(mwM[mwi2][mwi2])!=0) { mwt:=1; mwi:=mwi2; } }
    if (mwt==1) {
      mwa:=mwM[mwi][mwi];
      mwB:=0; for (mwl:=0;mwl<mwk;mwl++) { if (mwl!=mwi) { mwB:=mwB+2*mwM[mwi][mwl]*mwV[mwl]; } }
      mwC:=expand(mwR-mwa*mwV[mwi]^2-mwV[mwi]*mwB);
      mwu:=normal(mwV[mwi]+mwB/(2*mwa));
      mwT:=append(mwT,[mwa,mwu]);
      mwR:=expand(normal(mwC-mwB^2/(4*mwa)));
      mwV:=mwsauf(mwV,[mwi]);
    } else {
      for (mwi2:=0;mwi2<mwk-1 and mwt==0;mwi2++) { for (mwj2:=mwi2+1;mwj2<mwk and mwt==0;mwj2++) { if (normal(mwM[mwi2][mwj2])!=0) { mwt:=1; mwi:=mwi2; mwj:=mwj2; } } }
      mwa:=2*mwM[mwi][mwj];
      mwB:=0; mwC:=0;
      for (mwl:=0;mwl<mwk;mwl++) { if (mwl!=mwi and mwl!=mwj) { mwB:=mwB+2*mwM[mwi][mwl]*mwV[mwl]; mwC:=mwC+2*mwM[mwj][mwl]*mwV[mwl]; } }
      mwD:=expand(mwR-mwa*mwV[mwi]*mwV[mwj]-mwV[mwi]*mwB-mwV[mwj]*mwC);
      mwu:=normal(mwV[mwi]+mwC/mwa); mwv:=normal(mwV[mwj]+mwB/mwa);
      mwT:=append(mwT,[mwa/4,normal(mwu+mwv)]);
      mwT:=append(mwT,[-mwa/4,normal(mwu-mwv)]);
      mwR:=expand(normal(mwD-mwB*mwC/mwa));
      mwV:=mwsauf(mwV,[mwi,mwj]);
    }
  }
  mws:=0; for mwt in mwT do mws:=mws+(mwt[0]/denom(mwt[1])^2)*numer(mwt[1])^2; od;
  if (normal(expand(mws-mwq))!=0) { error("reductiongauss : erreur de vérification"); }
  mwp:=0; mwn:=0; mwok:=1;
  for mwt in mwT do mwsg:=sign(mwt[0]); if (mwsg==1) { mwp:=mwp+1; } else { if (mwsg==-1) { mwn:=mwn+1; } else { mwok:=0; } } od;
  if (mwok==1) { return [mws,size(mwT),[mwp,mwn]]; }
  return [mws,size(mwT),["_texte","signature indeterminee (depend des parametres)"]];
end
//==== MATRICES (matrices.mac) ====
//---- id (matrices.mac) : matrice identité
mwid(mwn):={ return mwzeromatrix(mwn,mwn)+idn(mwn); }
//---- matsym (matrices.mac) : matrice symétrique aléatoire, coefficients entiers entre a et b
mwmatsym(mwn,mwa,mwb):={ local mwM,mwi,mwj;
  mwM:=mwzeromatrix(mwn,mwn);
  for (mwi:=0;mwi<mwn;mwi++) { for (mwj:=mwi;mwj<mwn;mwj++) { mwM[mwi][mwj]:=mwa+rand(mwb-mwa+1); mwM[mwj][mwi]:=mwM[mwi][mwj]; } }
  return mwM;
}
//---- listeversmatrice (listes.mac)
mwlisteversmatrice(mwL,mwn,mwp):={ local mwM,mwi,mwl,mwj;
  mwM:=[]; for (mwi:=0;mwi<mwn;mwi++) { mwl:=[]; for (mwj:=0;mwj<mwp;mwj++) { mwl:=append(mwl,mwL[mwi*mwp+mwj]); } mwM:=append(mwM,mwl); }
  return mwM;
}
//---- creematrice (matrices.mac) : creematrice(f, v1, L1 | a1, b1, v2, L2 | a2, b2)
mwcreematrice:=proc() local mwA,mwf,mwv1,mwL1,mwk,mwv2,mwM,mwr,mwL2,mwc,mwl,mwmax,mwi;
  mwA:=tail(args); mwf:=mwA[0]; mwv1:=mwA[1];
  if (type(mwA[2])==vector) { mwL1:=mwA[2]; mwk:=3; } else { mwL1:=[]; for (mwi:=mwA[2];mwi<=mwA[3];mwi++) { mwL1:=append(mwL1,mwi); } mwk:=4; }
  mwv2:=mwA[mwk]; mwM:=[]; mwmax:=0;
  for mwr in mwL1 do
    if (type(mwA[mwk+1])==vector) { mwL2:=mwA[mwk+1]; }
    else { mwL2:=[]; for (mwi:=subst(mwA[mwk+1],mwv1=mwr);mwi<=subst(mwA[mwk+2],mwv1=mwr);mwi++) { mwL2:=append(mwL2,mwi); } }
    // eval : l'expression (citée par traduction.js) est calculée pour chaque case, comme dans une boucle
    mwl:=[]; for mwc in mwL2 do mwl:=append(mwl,normal(eval(subst(mwf,[mwv1,mwv2],[mwr,mwc])))); od;
    mwM:=append(mwM,mwl); if (size(mwl)>mwmax) { mwmax:=size(mwl); }
  od;
  for (mwi:=0;mwi<size(mwM);mwi++) { while (size(mwM[mwi])<mwmax) { mwM[mwi]:=append(mwM[mwi],0); } }
  return mwM;
end
//---- vecteur normal (coefficients de x, y, z) d'une équation
mwnormxyz(mweq):={ local mwe; mwe:=expand(mwexpr(mweq)); return [coeff(mwe,x,1),coeff(mwe,y,1),coeff(mwe,z,1)]; }
//---- matrotation (matrices.mac) : matrice d'une rotation vectorielle
mwmatrotation:=proc() local mwA,mwn,mwM,mwk,mwt,mww,mwn1,mwn2,mwww,mwK,mwI,mwu,mwv,mwuu,mwvp,mwvv,mwi,mwj,mwa,mwok;
  mwA:=tail(args); mwn:=size(mwA);
  mwok:=1; for mwa in mwA do if (type(mwa)==vector) { mwok:=0; } od;
  if (mwn>=1 and mwok==1) {
    mwM:=mwzeromatrix(2*mwn,2*mwn);
    for (mwk:=0;mwk<mwn;mwk++) { mwt:=mwA[mwk];
      mwM[2*mwk][2*mwk]:=cos(mwt); mwM[2*mwk][2*mwk+1]:=-sin(mwt); mwM[2*mwk+1][2*mwk]:=sin(mwt); mwM[2*mwk+1][2*mwk+1]:=cos(mwt); }
    return mwM;
  }
  if (mwn==2 and type(mwA[0])==vector) {
    if (mwesteq(mwA[0][0])) {
      if (size(mwA[0])!=2) { error("matrotation : l'axe se donne par 2 équations"); }
      mwn1:=mwnormxyz(mwA[0][0]); mwn2:=mwnormxyz(mwA[0][1]);
      mww:=[mwn1[1]*mwn2[2]-mwn1[2]*mwn2[1],mwn1[2]*mwn2[0]-mwn1[0]*mwn2[2],mwn1[0]*mwn2[1]-mwn1[1]*mwn2[0]];
    } else { mww:=mwcolonne(mwsanstag(mwA[0]),0); }
    if (size(mww)!=3) { error("matrotation : l'axe doit être un vecteur de l'espace"); }
    mwt:=mwA[1]; mwww:=normal(mwpsl(mww,mww));
    if (mwww==0) { error("matrotation : vecteur directeur nul"); }
    mwK:=[[0,-mww[2],mww[1]],[mww[2],0,-mww[0]],[-mww[1],mww[0],0]];
    mwM:=mwzeromatrix(3,3);
    for (mwi:=0;mwi<3;mwi++) { for (mwj:=0;mwj<3;mwj++) {
      mwM[mwi][mwj]:=simplify((mwi==mwj)*cos(mwt)+sin(mwt)/sqrt(mwww)*mwK[mwi][mwj]+(1-cos(mwt))*mww[mwi]*mww[mwj]/mwww); } }
    return mwM;
  }
  if (mwn==3 and type(mwA[0])==vector and type(mwA[1])==vector) {
    mwu:=mwcolonne(mwsanstag(mwA[0]),0); mwv:=mwcolonne(mwsanstag(mwA[1]),0); mwt:=mwA[2];
    if (size(mwu)!=size(mwv)) { error("matrotation : u et v de dimensions différentes"); }
    mwuu:=normal(mwpsl(mwu,mwu)); if (mwuu==0) { error("matrotation : u est nul"); }
    mwvp:=normal(mwv-mwpsl(mwv,mwu)/mwuu*mwu); mwvv:=normal(mwpsl(mwvp,mwvp));
    if (mwvv==0) { error("matrotation : u et v sont colinéaires"); }
    mwM:=mwzeromatrix(size(mwu),size(mwu));
    for (mwi:=0;mwi<size(mwu);mwi++) { for (mwj:=0;mwj<size(mwu);mwj++) {
      mwM[mwi][mwj]:=simplify((mwi==mwj)+(cos(mwt)-1)*(mwu[mwi]*mwu[mwj]/mwuu+mwvp[mwi]*mwvp[mwj]/mwvv)+sin(mwt)*(mwvp[mwi]*mwu[mwj]-mwu[mwi]*mwvp[mwj])/sqrt(mwuu*mwvv)); } }
    return mwM;
  }
  error("matrotation : arguments non reconnus");
end
//---- angle exact : reconnaît k*pi/n (n <= 24) dans une valeur calculée
mwanglepi(mwa):={ local mwf,mwn,mwk;
  mwa:=simplify(mwa); mwf:=evalf(mwa/pi);
  if (type(mwf)!=real and type(mwf)!=integer) { return mwa; }
  for (mwn:=1;mwn<=24;mwn++) { mwk:=round(mwf*mwn); if (abs(mwf*mwn-mwk)<1e-10) { return mwk*pi/mwn; } }
  return mwa;
}
//---- elementsrotation (matrices.mac) : [angle] dans le plan, [axe, angle] dans l'espace
mwelementsrotation(mwR):={ local mwn,mwc,mww,mwA,mwj,mwi,mwZ;
  mwR:=mwsanstag(mwR); mwn:=size(mwR);
  if (!mwestmatrice(mwR) or size(mwR[0])!=mwn) { error("elementsrotation : matrice carrée attendue"); }
  mwZ:=simplify(tran(mwR)*mwR-idn(mwn));
  for (mwi:=0;mwi<mwn;mwi++) { for (mwj:=0;mwj<mwn;mwj++) { if (normal(mwZ[mwi][mwj])!=0) { return ["_texte","ce n'est pas une matrice de rotation"]; } } }
  if (normal(simplify(det(mwR))-1)!=0) { return ["_texte","ce n'est pas une matrice de rotation"]; }
  if (mwn==2) { return [mwanglepi(arg(mwR[0][0]+i*mwR[1][0]))]; }
  if (mwn==3) {
    mwc:=simplify((mwR[0][0]+mwR[1][1]+mwR[2][2]-1)/2);
    mww:=simplify([[mwR[2][1]-mwR[1][2]],[mwR[0][2]-mwR[2][0]],[mwR[1][0]-mwR[0][1]]]);
    if (normal(mww[0][0])!=0 or normal(mww[1][0])!=0 or normal(mww[2][0])!=0) { return [mww,mwanglepi(acos(mwc))]; }
    if (normal(mwc-1)==0) { return [[[0],[0],[0]],0]; }
    mwA:=mwR+idn(3); mwj:=0;
    while (normal(mwA[0][mwj])==0 and normal(mwA[1][mwj])==0 and normal(mwA[2][mwj])==0) { mwj:=mwj+1; }
    return [[[mwA[0][mwj]],[mwA[1][mwj]],[mwA[2][mwj]]],pi];
  }
  error("elementsrotation : dimension 2 ou 3 seulement");
}
//---- projection orthogonale sur l'espace engendré par les colonnes de A (famille libre extraite : colonnes pivots)
mwprojortho(mwA):={ local mwpiv,mwB,mwj,mwn;
  mwn:=size(mwA); mwpiv:=mwechelonnee(mwA)[1];
  if (size(mwpiv)==0) { return mwzeromatrix(mwn,mwn); }
  mwB:=[]; for mwj in mwpiv do mwB:=append(mwB,mwcolonne(mwA,mwj)); od;
  mwB:=tran(mwB);
  return normal(mwB*inv(tran(mwB)*mwB)*tran(mwB));
}
//---- symortho (matrices.mac) : symétrie orthogonale (vecteurs ou matrice : sous-espace engendré ; équations + variables)
mwsymortho:=proc() local mwA,mwn,mwM,mwE,mwN,mwp,mwe,mwl,mwv,mwok;
  mwA:=tail(args); mwn:=size(mwA);
  mwok:=1; for mwe in mwA do if (!mwestmatrice(mwsanstag(mwe))) { mwok:=0; } od;
  if (mwn>=1 and mwok==1) {
    mwM:=mwsanstag(mwA[0]); for (mwe:=1;mwe<mwn;mwe++) { mwM:=mwaddcol(mwM,mwA[mwe]); }
    mwp:=size(mwM);
    return normal(2*mwprojortho(mwM)-idn(mwp));
  }
  if (mwn==2 and type(mwA[1])==vector) {
    mwE:=mwA[0]; if (type(mwE)!=vector) { mwE:=[mwE]; }
    mwN:=[]; for mwe in mwE do mwl:=[]; for mwv in mwA[1] do mwl:=append(mwl,coeff(expand(mwexpr(mwe)),mwv,1)); od; mwN:=append(mwN,mwl); od;
    mwp:=size(mwA[1]);
    return normal(idn(mwp)-2*mwprojortho(tran(mwN)));
  }
  error("symortho : arguments non reconnus");
end
//==== ROTATION (geometrie.mac) ====
//---- équation nettoyée : numérateur développé = 0
mwnettoyereq(mwe):={ local mwE,mwc,mwk,mwq;
  if (type(mwe)==vector) { return map(mwe,mwnettoyereq); }
  if (!mwesteq(mwe)) { return mwe; }
  mwE:=expand(numer(normal(left(mwe)-right(mwe))));
  // Maxima garde les racines au dénominateur : si tous les coefficients des termes en x, y, z sont multiples d'une même racine, on la retire
  mwc:=expand(mwE-subst(mwE,[x,y,z],[0,0,0]));
  if (inString(string(mwc),"sqrt")>=0) {
    for (mwk:=2;mwk<=50;mwk++) { mwq:=normal(mwc/sqrt(mwk)); if (inString(string(mwq),"sqrt")<0) { return expand(normal(mwE/sqrt(mwk)))=0; } }
  }
  return mwE=0;
}
//---- formule de Rodrigues : image du point P (liste) par la rotation d'angle th autour de la droite (A, u), u unitaire
mwrodrigues(mwP,mwA,mwu,mwth):={ local mwV; mwV:=mwP-mwA; return mwA+mwV*cos(mwth)+cross(mwu,mwV)*sin(mwth)+mwu*mwpsl(mwu,mwV)*(1-cos(mwth)); }
//---- rotation de l'objet : autour du point mwref (plan) ou de la droite mwref (espace), d'angle mwang
mwrotation(mwo,mwref,mwang):={ local mwdim,mwpt,mwcx,mwcy,mwI,mwres,mwA,mww,mwu;
  if (type(mwref)==vector and size(mwref)==2 and !mwesteq(mwref[0])) { mwdim:=2; }
  else { if (type(mwref)==vector and size(mwref)==2 and mwesteq(mwref[0])) { mwdim:=3; } else { error("Référence invalide."); } }
  mwpt:=(type(mwo)==vector and (size(mwo)==0 or !mwesteq(mwo[0])));
  if (mwdim==2) {
    mwcx:=mwref[0]; mwcy:=mwref[1];
    if (mwpt) { return simplify([mwcx+(mwo[0]-mwcx)*cos(mwang)-(mwo[1]-mwcy)*sin(mwang),mwcy+(mwo[0]-mwcx)*sin(mwang)+(mwo[1]-mwcy)*cos(mwang)]); }
    mwI:=[mwcx+(x-mwcx)*cos(mwang)+(y-mwcy)*sin(mwang),mwcy-(x-mwcx)*sin(mwang)+(y-mwcy)*cos(mwang)];
    mwres:=simplify(expand(subst(mwo,[x,y],mwI)));
    return mwnettoyereq(mwres);
  }
  mwA:=mwpointsurdroite3D(mwref,[x,y,z]);
  mww:=mwcolonne(mwvecteurdirecteur(mwref),0);
  mwu:=mww/sqrt(mwpsl(mww,mww));
  if (mwpt) { return simplify(mwrodrigues(mwo,mwA,mwu,mwang)); }
  mwI:=mwrodrigues([x,y,z],mwA,mwu,-mwang);
  mwres:=simplify(expand(subst(mwo,[x,y,z],mwI)));
  return mwnettoyereq(mwres);
}
//==== LISTES ET STATISTIQUES (listes.mac, descriptive.mac, ensembles.mac) ====
//---- userliste, echantillon (listes.mac)
mwuserliste:=proc() local mwA,mwn,mwr,mwp,mwk,mwM;
  mwA:=tail(args); mwn:=size(mwA); mwr:=[];
  if (mwn==0) { return []; }
  if (mwn==1 and mwestmatrice(mwsanstag(mwA[0]))) {
    mwM:=mwsanstag(mwA[0]);
    if (size(mwM[0])!=2) { error("userliste : la matrice doit avoir deux colonnes (valeurs, effectifs)"); }
    for mwp in mwM do for (mwk:=0;mwk<mwp[1];mwk++) { mwr:=append(mwr,mwp[0]); } od;
    return mwr;
  }
  if (mwn==2) { for (mwp:=0;mwp<size(mwA[0]);mwp++) { for (mwk:=0;mwk<mwA[1][mwp];mwk++) { mwr:=append(mwr,mwA[0][mwp]); } } return mwr; }
  for mwp in mwA do for (mwk:=0;mwk<mwp[1];mwk++) { mwr:=append(mwr,mwp[0]); } od;
  return mwr;
end
//---- tableau (descriptive.mac) : listes = colonnes, ou une liste de listes = lignes
mwtableau:=proc() local mwL,mwn,mwl,mwt;
  mwL:=tail(args); mwn:=size(mwL);
  if (mwn==0) { error("tableau : il faut au moins une liste"); }
  for mwl in mwL do if (type(mwl)!=vector) { return ["_texte","les arguments doivent etre des listes"]; } od;
  mwt:=1; if (mwn==1 and size(mwL[0])>0) { for mwl in mwL[0] do if (type(mwl)!=vector) { mwt:=0; } od; } else { mwt:=0; }
  if (mwt==1) {
    for mwl in mwL[0] do if (size(mwl)!=size(mwL[0][0])) { return ["_texte"," les lignes n'ont pas toutes la meme longueur"]; } od;
    return mwL[0];
  }
  for mwl in mwL do if (size(mwl)!=size(mwL[0])) { return ["_texte","les listes n'ont pas toutes la meme longueur"]; } od;
  if (size(mwL[0])==0) { return ["_texte","tableau : les listes sont vides"]; }
  return tran(mwL);
end
//---- vérité d'une condition (égalité, inégalité, booléen) ; faux si elle ne peut pas être décidée
mwvrai(mwc):={ local mwo,mwg,mwd;
  if (mwc==true) { return true; } if (mwc==false) { return false; }
  if (type(mwc)!=expression) { return false; }
  mwo:=string(sommet(mwc));
  if (mwo=="'and'") { return mwvrai(op(mwc)[0]) and mwvrai(op(mwc)[1]); }
  if (mwo=="'or'") { return mwvrai(op(mwc)[0]) or mwvrai(op(mwc)[1]); }
  if (mwo=="'='" or mwo=="'=='") { return normal(left(mwc)-right(mwc))==0; }
  if (mwo=="'!='") { return normal(left(mwc)-right(mwc))!=0; }
  mwg:=evalf(left(mwc)); mwd:=evalf(right(mwc));
  if ((type(mwg)!=real and type(mwg)!=integer) or (type(mwd)!=real and type(mwd)!=integer)) { return false; }
  if (mwo=="'<'") { return mwg<mwd; } if (mwo=="'>'") { return mwg>mwd; }
  if (mwo=="'<='") { return mwg<=mwd; } if (mwo=="'>='") { return mwg>=mwd; }
  return false;
}
//---- sousechantillon (descriptive.mac) : sousechantillon(M, v, conditions…, numéros de colonnes…)
//     les conditions arrivent non évaluées (quote, ajouté par traduction.js)
mwsousechantillon:=proc() local mwA,mwM,mwv,mwC,mwK,mwa,mwr,mwok,mwc,mwR,mwl,mwk;
  mwA:=tail(args); mwM:=mwsanstag(mwA[0]); mwv:=mwA[1]; mwC:=[]; mwK:=[];
  for (mwa:=2;mwa<size(mwA);mwa++) { if (type(mwA[mwa])==integer) { mwK:=append(mwK,mwA[mwa]); } else { mwC:=append(mwC,mwA[mwa]); } }
  mwR:=[];
  for mwr in mwM do
    mwok:=true;
    for mwc in mwC do if (mwok and !mwvrai(eval(subst(mwc,mwv,mwr)))) { mwok:=false; } od;
    if (mwok) {
      if (size(mwK)==0) { mwR:=append(mwR,mwr); }
      else { mwl:=[]; for mwk in mwK do mwl:=append(mwl,mwr[mwk-1]); od; mwR:=append(mwR,mwl); }
    }
  od;
  return mwR;
end
//---- tirage (listes.mac) : option 1 sans remise, option 2 avec remise
mwtirage(mwL,mwn,mwopt):={ local mwr,mwc,mwk,mwp;
  mwr:=[]; mwc:=mwL;
  for (mwk:=0;mwk<mwn;mwk++) {
    if (size(mwc)>0) {
      mwp:=rand(size(mwc)); mwr:=append(mwr,mwc[mwp]);
      if (mwopt==1) { mwc:=mwsauf(mwc,[mwp]); }
    }
  }
  return mwr;
}
//---- melanger (listes.mac) : liste, ou matrice (1 : tous les coefficients, 2 : les lignes, 3 : les colonnes)
mwmelanger:=proc() local mwA,mwM,mwL,mwP,mwr,mwk,mwn,mwp;
  mwA:=tail(args); mwM:=mwsanstag(mwA[0]);
  if (size(mwA)==1) { mwP:=randperm(size(mwM)); mwr:=[]; for mwk in mwP do mwr:=append(mwr,mwM[mwk]); od; return mwr; }
  if (mwA[1]==1) {
    mwn:=size(mwM); mwp:=size(mwM[0]);
    mwL:=[]; for mwr in mwM do mwL:=concat(mwL,mwr); od;
    mwP:=randperm(size(mwL)); mwr:=[]; for mwk in mwP do mwr:=append(mwr,mwL[mwk]); od;
    return mwlisteversmatrice(mwr,mwn,mwp);
  }
  if (mwA[1]==2) { mwP:=randperm(size(mwM)); mwr:=[]; for mwk in mwP do mwr:=append(mwr,mwM[mwk]); od; return mwr; }
  if (mwA[1]==3) { mwM:=tran(mwM); mwP:=randperm(size(mwM)); mwr:=[]; for mwk in mwP do mwr:=append(mwr,mwM[mwk]); od; return tran(mwr); }
  error("melanger : option 1, 2 ou 3");
end
//---- souslisteconditionnelle (listes.mac) : pair, impair, premier (comme primep de Maxima : -3 est premier), multiple(k), diviseur(k), ineq(condition en x)
mwsouslisteconditionnelle:=proc() local mwA,mwL,mwc,mwo,mwr,mwe;
  mwA:=tail(args); mwL:=mwA[0]; mwc:=string(mwA[1]);
  if (size(mwA)>=3) { mwo:=mwA[2]; } else { mwo:=0; }
  mwr:=[];
  for mwe in mwL do
    if (mwc=="pair" and type(mwe)==integer and irem(mwe,2)==0) { mwr:=append(mwr,mwe); }
    if (mwc=="impair" and type(mwe)==integer and irem(mwe,2)!=0) { mwr:=append(mwr,mwe); }
    if (mwc=="premier" and type(mwe)==integer and abs(mwe)>1 and is_prime(abs(mwe))) { mwr:=append(mwr,mwe); }
    if (mwc=="multiple" and type(mwe)==integer and irem(mwe,mwo)==0) { mwr:=append(mwr,mwe); }
    if (mwc=="diviseur" and type(mwe)==integer and mwe!=0 and irem(mwo,mwe)==0) { mwr:=append(mwr,mwe); }
    if (mwc=="ineq" and mwvrai(subst(mwo,x=mwe))) { mwr:=append(mwr,mwe); }
  od;
  if (member(mwc,["pair","impair","premier","multiple","diviseur","ineq"])==0) { error("Condition inconnue"); }
  return mwr;
end
//---- ensembleversliste = listify (ensembles.mac)
mwelements(mwE):={ if (type(mwE)==vector and size(mwE)>0 and type(mwE[0])==string and mwE[0]=="_ensemble") { return tail(mwE); } return mwE; }
//---- éléments distincts d'une liste (ordre conservé)
mwdistincts(mwL):={ local mwR,mwk;
  mwR:=[];
  for (mwk:=0;mwk<size(mwL);mwk++) { if (member(mwL[mwk],mwR)==0) { mwR:=append(mwR,mwL[mwk]); } }
  return mwR;
}
//---- ensembleversliste (ensembles.mac, listify) : éléments distincts rangés
mwensembleversliste(mwE):={ local mwL;
  mwL:=mwdistincts(mwelements(mwE));
  if (size(mwL)>0 and type(evalf(sum(mwL)))==real) { return sort(mwL); }
  return mwL;
}
//---- listeversensemble (ensembles.mac, setify)
mwlisteversensemble(mwL):={ return mwensemble(mwdistincts(mwelements(mwL))); }
//---- partitionsensemble (ensembles.mac, set_partitions) : partitions d'un ensemble, en n parties si n est donné
mwpartsL(mwL):={ local mwP,mwR,mwp,mwi,mwq,mwx;
  if (size(mwL)==0) { return [[]]; }
  mwx:=mwL[0]; mwP:=mwpartsL(tail(mwL)); mwR:=[];
  for mwp in mwP do
    mwR:=append(mwR,[[mwx],op(mwp)]);
    for (mwi:=0;mwi<size(mwp);mwi++) { mwq:=[op(mwp)]; mwq[mwi]:=[mwx,op(mwp[mwi])]; mwR:=append(mwR,mwq); }
  od;
  return mwR;
}
//----
mwpartitionsensemble:=proc() local mwA,mwL,mwP,mwR,mwp,mwB,mwb,mwn,mwM,mwa;
  // option "M" (matrice colonne) ou "L" (liste, par défaut), n'importe où après l'ensemble
  mwA:=[]; mwM:=false;
  for mwa in tail(args) do if (mwa=="M") { mwM:=true; } else { if (mwa!="L") { mwA:=append(mwA,mwa); } } od;
  if (type(mwA[0])!=vector or size(mwA[0])==0 or type(mwA[0][0])!=string or mwA[0][0]!="_ensemble") { error("partitionsensemble : le premier argument doit être un ensemble"); }
  mwL:=mwdistincts(mwelements(mwA[0]));
  mwP:=mwpartsL(mwL); mwR:=[];
  for mwp in mwP do
    if (size(mwA)<2 or size(mwp)==mwA[1]) { mwB:=[]; for mwb in mwp do mwB:=append(mwB,mwensemble(mwb)); od; mwR:=append(mwR,mwensemble(mwB)); }
  od;
  // en colonne : une partition par ligne, rangées comme l'ensemble (tri fait à l'affichage)
  if (mwM) { return concat(["_colonneens"],mwR); }
  return mwensemble(mwR);
end
//---- partitionscolonne (ancien nom) : partitions en colonne
mwpartitionscolonne:=proc() return mwpartitionsensemble(op(tail(args)),"M"); end
//---- ensembleparties (ensembles.mac, powerset) : parties d'un ensemble, de k éléments si k est donné
mwensembleparties:=proc() local mwA,mwL,mwR,mwS,mwx,mwp,mwk;
  mwA:=tail(args); mwL:=mwdistincts(mwelements(mwA[0])); mwR:=[[]];
  for mwx in mwL do mwS:=[]; for mwp in mwR do mwS:=append(mwS,mwp); mwS:=append(mwS,[op(mwp),mwx]); od; mwR:=mwS; od;
  mwS:=[];
  for mwp in mwR do if (size(mwA)<2 or size(mwp)==mwA[1]) { mwS:=append(mwS,mwensemble(mwp)); } od;
  return mwensemble(mwS);
end
//---- racines : base des puissances fractionnaires factorisée (sqrt(4*x^2+4*x+1) -> abs(2*x+1))
mwracinesfact(mwe):={ local mwf;
  if (type(mwe)!=expression) { return mwe; }
  mwf:=[feuille(mwe)];
  if (sommet(mwe)=='^' and size(mwf)==2 and type(mwf[1])==rational) { return factor(mwf[0])^mwf[1]; }
  return sommet(mwe)(op(map(mwf,mwracinesfact)));
}
//---- simplifier (polynomes.mac) : simplification générale ; garde l'écriture la plus simple
mwfeuilles(mwe):={ local mws,mwf; if (type(mwe)==rational) { return 2; } if (type(mwe)!=expression) { return 1; } mws:=1; for mwf in [feuille(mwe)] do mws:=mws+mwfeuilles(mwf); od; return mws; }
//----
mwsimpnote(mwe):={ local mwn,mwk,mws; mws:=string(mwe); mwn:=1000*mwfeuilles(mwe)+size(mws);
  // chaque factorielle compte comme deux symboles de plus : (n+2)!/(n-1)! -> n*(n+1)*(n+2)
  for (mwk:=0;mwk<size(mws);mwk++) { if (mws[mwk]=="!") { mwn:=mwn+2000; } } if (contains(string(denom(mwe)),"sqrt")>0) { mwn:=mwn+3000; } return mwn; }
//----
mwsimpessai(mwf,mwe):={ local mwv; try { mwv:=mwf(mwe); } catch(mwerr) { mwv:=mwe; } return mwv; }
//----
mwsimplifier(mwe):={ local mwr,mwC,mwc,mwb;
  if (type(mwe)==vector) { if (size(mwe)>0 and type(mwe[0])==string) { return concat([mwe[0]],map(tail(mwe),mwsimplifier)); } return map(mwe,mwsimplifier); }
  if (type(mwe)==string) { return mwe; }
  if (type(mwe)==expression and member(sommet(mwe),['=','<','>','<=','>=','!='])>0) { return sommet(mwe)(op(map([feuille(mwe)],mwsimplifier))); }
  mwr:=mwsimpessai(normal,mwe);
  mwC:=[mwr,mwsimpessai(simplify,mwe),mwsimpessai(mwt->tcollect(simplify(mwt)),mwe),mwsimpessai(mwt->trigsin(normal(mwt)),mwe),
        mwsimpessai(mwt->trigcos(normal(mwt)),mwe),mwsimpessai(mwt->lncollect(simplify(mwt)),mwe),mwsimpessai(mwt->normal(simplify(mwt)),mwe),
        mwsimpessai(tcollect,mwe),mwsimpessai(mwt->tcollect(normal(mwt)),mwe),mwsimpessai(mwt->normal(expand(mwt)),mwe),
        mwsimpessai(mwt->normal(mwracinesfact(mwt)),mwe),mwsimpessai(mwt->simplify(mwracinesfact(mwt)),mwe)];
  // factorielles : quotient écrit comme un produit factorisé
  if (contains(string(mwe),"!")>0) { mwC:=append(mwC,mwsimpessai(mwt->factor(simplify(mwt)),mwe)); }
  if (mwsimpessai(denom,mwe)==1) { mwC:=append(mwC,mwe); }
  mwb:=mwC[0];
  for mwc in mwC do if (mwsimpnote(mwc)<mwsimpnote(mwb)) { mwb:=mwc; } od;
  return mwb;
}
//---- card (ensembles.mac, cardinality) : nombre d'éléments distincts
mwcard(mwE):={ return size(mwdistincts(mwelements(mwE))); }
//---- creerensemble (ensembles.mac) : creerliste puis ensemble ; un ensemble en 3e argument est lu comme une liste
mwcreerensemble:=proc() local mwA;
  mwA:=tail(args);
  if (size(mwA)>=3) { mwA[2]:=mwelements(mwA[2]); }
  return mwensemble(mwdistincts(mwcreerliste(op(mwA))));
end
//---- matantisym (matrices.mac) : matrice antisymétrique aléatoire, coefficients entiers entre a et b
mwmatantisym(mwn,mwa,mwb):={ local mwM,mwi,mwj;
  mwM:=mwzeromatrix(mwn,mwn);
  for (mwi:=0;mwi<mwn;mwi++) { for (mwj:=mwi+1;mwj<mwn;mwj++) { mwM[mwi][mwj]:=mwa+rand(mwb-mwa+1); mwM[mwj][mwi]:=-mwM[mwi][mwj]; } }
  return mwM;
}
//---- matriceorthogonale (matrices.mac) : Cayley (entier n), Householder (vecteur colonne), Gram-Schmidt (matrice carrée)
mwmatriceorthogonale:=proc() local mwA,mwn,mwp,mwK,mwI,mwv,mwvv,mwM,mwes,mwj,mww,mwe,mwnw;
  mwA:=tail(args); mwn:=size(mwA);
  if ((mwn==1 or mwn==3) and type(mwA[0])==integer and mwA[0]>=1) {
    mwp:=mwA[0];
    if (mwn==3) { mwK:=mwmatantisym(mwp,mwA[1],mwA[2]); } else { mwK:=mwmatantisym(mwp,-2,2); }
    mwI:=idn(mwp);
    return normal((mwI-mwK)*inv(mwI+mwK));
  }
  if (mwn==1 and mwestmatrice(mwsanstag(mwA[0])) and size(mwsanstag(mwA[0])[0])==1) {
    mwv:=mwcolonne(mwsanstag(mwA[0]),0); mwvv:=normal(mwpsl(mwv,mwv));
    if (mwvv==0) { return ["_texte","matriceorthogonale : vecteur nul"]; }
    mwM:=mwzeromatrix(size(mwv),size(mwv));
    for (mwj:=0;mwj<size(mwv);mwj++) { for (mwe:=0;mwe<size(mwv);mwe++) { mwM[mwj][mwe]:=normal((mwj==mwe)-2*mwv[mwj]*mwv[mwe]/mwvv); } }
    return mwM;
  }
  if (mwn==1 and mwestmatrice(mwsanstag(mwA[0]))) {
    mwM:=mwsanstag(mwA[0]); mwp:=size(mwM);
    if (size(mwM[0])!=mwp) { return ["_texte","matrice non carrée"]; }
    mwes:=[];
    for (mwj:=0;mwj<mwp;mwj++) {
      mww:=mwcolonne(mwM,mwj);
      for mwe in mwes do mww:=mww-mwpsl(mwcolonne(mwM,mwj),mwe)*mwe; od;
      mww:=simplify(mww);
      if (normal(mwpsl(mww,mww))==0) { return ["_texte","colonnes liées"]; }
      mwes:=append(mwes,simplify(mww/sqrt(mwpsl(mww,mww))));
    }
    return tran(mwes);
  }
  return ["_texte","matriceorthogonale : arguments non reconnus"];
end
//---- estorthogonale (matrices.mac) : tM.M = I ?
mwestorthogonale(mwM):={ local mwZ,mwi,mwj;
  mwM:=mwsanstag(mwM);
  if (!mwestmatrice(mwM) or size(mwM)!=size(mwM[0])) { return false; }
  mwZ:=simplify(tran(mwM)*mwM-idn(size(mwM)));
  for (mwi:=0;mwi<size(mwM);mwi++) { for (mwj:=0;mwj<size(mwM);mwj++) { if (normal(mwZ[mwi][mwj])!=0) { return false; } } }
  return true;
}
//==== ENSEMBLES : opérations (ensembles.mac, listes.mac) ====
//---- ensemble vide écrit ∅ (ensvide de ensembles.mac : le mot « ensemblevide » devient ∅ dans Word)
mwensvide(mwE):={ if (size(mwelements(mwE))==0) { return ["_symbole","∅"]; } return mwE; }
//---- éléments distincts d'un ensemble ; ∅ (résultat d'une autre opération) est l'ensemble vide
mwenselts(mwE):={
  if (type(mwE)==vector and size(mwE)==2 and mwE[0]=="_symbole" and mwE[1]=="∅") { return []; }
  return mwdistincts(mwelements(mwE));
}
//---- unir (listes.mac, alias union) : apply(append, args) ; sur des ensembles, c'est la réunion
mwunir:=proc() local mwA,mwR,mwE,mwens;
  mwA:=tail(args); mwR:=[]; mwens:=false;
  for mwE in mwA do
    if (type(mwE)==vector and size(mwE)>0 and type(mwE[0])==string) { mwens:=true; }
    mwR:=concat(mwR,mwenselts(mwE));
  od;
  if (mwens) { return mwensemble(mwdistincts(mwR)); }
  return mwR;
end
//---- inter (ensembles.mac) : intersection de deux ensembles ou plus, ∅ si elle est vide
mwinter:=proc() local mwA,mwR,mwS,mwx,mwE;
  mwA:=tail(args); mwR:=mwenselts(mwA[0]);
  for mwE in tail(mwA) do
    mwS:=mwenselts(mwE); mwR:=select(mwx->member(mwx,mwS)>0,mwR);
  od;
  return mwensvide(mwensemble(mwR));
end
//---- differenceensembles (ensembles.mac, setdifference) : éléments du premier qui ne sont dans aucun des suivants
mwdifferenceensembles:=proc() local mwA,mwR,mwS,mwx,mwE;
  mwA:=tail(args); mwR:=mwenselts(mwA[0]);
  for mwE in tail(mwA) do
    mwS:=mwenselts(mwE); mwR:=select(mwx->member(mwx,mwS)==0,mwR);
  od;
  return mwensvide(mwensemble(mwR));
end
//---- differencesymetrique (ensembles.mac, symmdifference) : éléments présents dans un nombre impair d'ensembles
mwdifferencesymetrique:=proc() local mwA,mwT,mwR,mwx,mwn,mwE;
  mwA:=tail(args); mwT:=[];
  for mwE in mwA do mwT:=concat(mwT,mwenselts(mwE)); od;
  mwR:=[];
  for mwx in mwdistincts(mwT) do
    mwn:=0; for mwE in mwA do if (member(mwx,mwenselts(mwE))>0) { mwn:=mwn+1; } od;
    if (irem(mwn,2)==1) { mwR:=append(mwR,mwx); }
  od;
  return mwensvide(mwensemble(mwR));
end
//---- complementaire (ensembles.mac) : complémentaire de A dans B ; « Erreur » si A n'est pas inclus dans B
mwcomplementaire(mwA,mwB):={ local mwa,mwb,mwx;
  mwa:=mwenselts(mwA); mwb:=mwenselts(mwB);
  for mwx in mwa do if (member(mwx,mwb)==0) { return ["_texte","Erreur"]; } od;
  return mwensemble(select(mwx->member(mwx,mwa)==0,mwb));
}
//---- sousensemble (ensembles.mac) : souslisteconditionnelle appliquée aux éléments, résultat en ensemble
mwsousensemble:=proc() local mwA;
  mwA:=tail(args);
  if (size(mwA)==2) { return mwensemble(mwdistincts(mwsouslisteconditionnelle(mwenselts(mwA[0]),mwA[1]))); }
  return mwensemble(mwdistincts(mwsouslisteconditionnelle(mwenselts(mwA[0]),mwA[1],mwA[2])));
end
//---- classesequivalence (ensembles.mac, equiv_classes) : classesequivalence(E, [x,y], relation)
//     la relation arrive non évaluée (quote, ajouté par traduction.js) ; comme Maxima, deux éléments liés
//     (dans un sens ou dans l'autre) sont dans la même classe, puis on prend la fermeture transitive
mwclassesequivalence:=proc() local mwA,mwL,mwV,mwr,mwn,mwc,mwi,mwj,mwa,mwb,mwR,mwk,mwB;
  mwA:=tail(args); mwL:=mwenselts(mwA[0]); mwV:=mwA[1]; mwr:=mwA[2]; mwn:=size(mwL);
  mwc:=seq(mwi,mwi,0,mwn-1);
  for (mwi:=0;mwi<mwn;mwi++) {
    for (mwj:=0;mwj<mwn;mwj++) {
      if (mwi!=mwj and mwc[mwi]!=mwc[mwj]) {
        if (mwvrai(eval(subst(mwr,mwV,[mwL[mwi],mwL[mwj]])))) {
          mwa:=mwc[mwi]; mwb:=mwc[mwj];
          for (mwk:=0;mwk<mwn;mwk++) { if (mwc[mwk]==mwb) { mwc[mwk]:=mwa; } }
        }
      }
    }
  }
  mwR:=[];
  for mwa in mwdistincts(mwc) do
    mwB:=[]; for (mwk:=0;mwk<mwn;mwk++) { if (mwc[mwk]==mwa) { mwB:=append(mwB,mwL[mwk]); } }
    mwR:=append(mwR,mwensemble(mwB));
  od;
  return mwensemble(mwR);
end
//==== DÉNOMBREMENT : nombres de Stirling et de Bell (fonctions de Maxima stirling2 et belln) ====
//---- stirling2(n,k) : nombre de partitions d'un ensemble à n éléments en k parties (alias stirling)
mwstirling2(mwn,mwk):={ local mwj,mws;
  if (type(mwn)==vector) { return map(mwn,mwt->mwstirling2(mwt,mwk)); }
  if (type(mwn)!=integer or type(mwk)!=integer or mwn<0 or mwk<0) { return ["_texte","stirling : deux entiers positifs attendus"]; }
  if (mwk>mwn) { return 0; }
  if (mwn==0) { return 1; }
  if (mwk==0) { return 0; }
  mws:=0;
  for (mwj:=0;mwj<=mwk;mwj++) { mws:=mws+(-1)^mwj*comb(mwk,mwj)*(mwk-mwj)^mwn; }
  return mws/factorial(mwk);
}
//---- belln(n) : nombre de partitions d'un ensemble à n éléments (somme des stirling2(n,k))
mwbelln(mwn):={ local mwk,mws;
  if (type(mwn)==vector) { return map(mwn,mwbelln); }
  if (type(mwn)!=integer or mwn<0) { return ["_texte","belln : un entier positif attendu"]; }
  mws:=0; for (mwk:=0;mwk<=mwn;mwk++) { mws:=mws+mwstirling2(mwn,mwk); }
  return mws;
}
//==== SYSTÈMES ET DÉCOMPOSITIONS (systèmes.mac, matrices.mac) ====
//---- matricesysteme([équations],[inconnues]) : [A, B] avec A.X = B
mwmatricesysteme:=proc() local mwA,mwE,mwV,mwf,mwM,mwB,mwl,mwc,mwi,mwj,mwv,mwreste;
  mwA:=tail(args);
  if (size(mwA)==0 or size(mwA)>2) { return ["_texte","matricesysteme : arguments non reconnus"]; }
  mwE:=mwA[0]; if (type(mwE)!=vector) { mwE:=[mwE]; }
  if (size(mwA)==2) { mwV:=mwA[1]; if (type(mwV)!=vector) { mwV:=[mwV]; } } else { mwV:=lname(mwE); }
  mwM:=[]; mwB:=[];
  for (mwi:=0;mwi<size(mwE);mwi++) {
    mwf:=mwE[mwi];
    if (type(mwf)==expression and sommet(mwf)=='=') { mwf:=left(mwf)-right(mwf); }
    mwf:=expand(mwf);
    mwl:=[]; for mwv in mwV do mwl:=append(mwl,normal(coeff(mwf,mwv,1))); od;
    mwc:=normal(subst(mwf,mwV,seq(0,mwj,1,size(mwV))));
    // linéarité : aucun coefficient ne contient une inconnue, et f = somme a_ij x_j + c
    for mwv in mwV do for mwj in mwl do if (contains(lname(mwj),mwv)>0) { return ["_texte","matricesysteme : système non linéaire"]; } od; od;
    mwreste:=normal(mwf-sum(mwl[mwj]*mwV[mwj],mwj,0,size(mwV)-1)-mwc);
    if (mwreste!=0) { return ["_texte","matricesysteme : l'équation "+string(mwi+1)+" n'est pas linéaire"]; }
    mwM:=append(mwM,mwl); mwB:=append(mwB,[normal(-mwc)]);
  }
  return [concat(["_matrice"],mwM),concat(["_matrice"],mwB)];
end
//---- decompositionLU(A) : [P, L, U] avec P.A = L.U ; échange de lignes seulement si le pivot est nul (comme Maxima)
mwdecompositionLU(mwA):={ local mwn,mwU,mwM,mwP,mwpiv,mwm,mwt,mwi,mwj,mwc;
  mwA:=mwsanstag(mwA);
  if (!mwestmatrice(mwA) or size(mwA)!=size(mwA[0])) { return ["_texte","matrice carrée attendue"]; }
  mwn:=size(mwA); mwU:=mwA; mwM:=mwzeromatrix(mwn,mwn); mwP:=mwidn(mwn);
  for (mwj:=0;mwj<mwn-1;mwj++) {
    mwpiv:=mwj;
    while (mwpiv<mwn and normal(mwU[mwpiv][mwj])==0) { mwpiv:=mwpiv+1; }
    if (mwpiv<mwn) {
      if (mwpiv!=mwj) {
        mwt:=mwU[mwj]; mwU[mwj]:=mwU[mwpiv]; mwU[mwpiv]:=mwt;
        mwt:=mwP[mwj]; mwP[mwj]:=mwP[mwpiv]; mwP[mwpiv]:=mwt;
        for (mwc:=0;mwc<mwj;mwc++) { mwt:=mwM[mwj][mwc]; mwM[mwj][mwc]:=mwM[mwpiv][mwc]; mwM[mwpiv][mwc]:=mwt; }
      }
      for (mwi:=mwj+1;mwi<mwn;mwi++) {
        mwm:=normal(mwU[mwi][mwj]/mwU[mwj][mwj]); mwM[mwi][mwj]:=mwm;
        for (mwc:=mwj;mwc<mwn;mwc++) { mwU[mwi][mwc]:=normal(mwU[mwi][mwc]-mwm*mwU[mwj][mwc]); }
      }
    }
  }
  for (mwi:=0;mwi<mwn;mwi++) { mwM[mwi][mwi]:=1; }
  return [concat(["_matrice"],mwP),concat(["_matrice"],mwM),concat(["_matrice"],mwU)];
}
//---- matrice identité (liste de lignes)
mwidn(mwn):={ local mwr,mwi; mwr:=mwzeromatrix(mwn,mwn); for (mwi:=0;mwi<mwn;mwi++) { mwr[mwi][mwi]:=1; } return mwr; }
//---- resolutionLU(A, b) : solution de A.x = b par P.A = L.U (descente L.y = P.b, puis remontée U.x = y)
mwresolutionLU(mwA,mwb):={ local mwD,mwP,mwL,mwU,mwn,mwc,mwy,mwx,mwi,mwj;
  mwA:=mwsanstag(mwA); mwb:=mwsanstag(mwb);
  if (type(mwb)==vector and size(mwb)>0 and type(mwb[0])==vector) { mwb:=mwcolonne(mwb,0); }
  mwD:=mwdecompositionLU(mwA);
  if (mwD[0]=="_texte") { return mwD; }
  mwP:=tail(mwD[0]); mwL:=tail(mwD[1]); mwU:=tail(mwD[2]); mwn:=size(mwA);
  if (size(mwb)!=mwn) { return ["_texte","b doit avoir autant de lignes que A"]; }
  mwc:=[]; for (mwi:=0;mwi<mwn;mwi++) { mwc:=append(mwc,sum(mwP[mwi][mwj]*mwb[mwj],mwj,0,mwn-1)); }
  mwy:=seq(0,mwi,1,mwn);
  for (mwi:=0;mwi<mwn;mwi++) { mwy[mwi]:=normal(mwc[mwi]-sum(mwL[mwi][mwj]*mwy[mwj],mwj,0,mwi-1)); }
  mwx:=seq(0,mwi,1,mwn);
  for (mwi:=mwn-1;mwi>=0;mwi--) {
    if (normal(mwU[mwi][mwi])==0) { return ["_texte","resolutionlu : A n'est pas inversible"]; }
    mwx[mwi]:=normal((mwy[mwi]-sum(mwU[mwi][mwj]*mwx[mwj],mwj,mwi+1,mwn-1))/mwU[mwi][mwi]);
  }
  return concat(["_matrice"],map(mwx,mwt->[mwt]));
}
//---- pivot (ou norme) nul : 0 exact, ou décimal plus petit que 1e-10 fois l'échelle donnée
mwpresquenul(mwp,mwechelle):={ local mwq;
  mwq:=normal(mwp);
  if (mwq==0) { return true; }
  if (size(lname(mwq))==0) { mwq:=evalf(mwq); if (type(mwq)==real or type(mwq)==integer) { return abs(mwq)<=1e-10*abs(evalf(mwechelle)); } }
  return false;
}
//---- doolittle(A) : [L, U] avec A = L.U, L à diagonale unité ; arrêt sur un pivot nul avant la dernière ligne
mwdoolittle(mwA):={ local mwn,mwL,mwU,mwi,mwj,mwk,mwarret;
  mwA:=mwsanstag(mwA);
  if (!mwestmatrice(mwA)) { return [["_texte","l'argument doit être une matrice"]]; }
  mwn:=size(mwA);
  if (size(mwA[0])!=mwn) { return [["_texte","la matrice doit être carrée"]]; }
  mwL:=mwidn(mwn); mwU:=mwzeromatrix(mwn,mwn); mwarret:=-1;
  for (mwi:=0;mwi<mwn and mwarret<0;mwi++) {
    for (mwj:=mwi;mwj<mwn;mwj++) { mwU[mwi][mwj]:=normal(mwA[mwi][mwj]-sum(mwL[mwi][mwk]*mwU[mwk][mwj],mwk,0,mwi-1)); }
    if (mwi<mwn-1 and mwpresquenul(mwU[mwi][mwi],1)) { mwarret:=mwi+1; }
    else {
      for (mwj:=mwi+1;mwj<mwn;mwj++) { mwL[mwj][mwi]:=normal((mwA[mwj][mwi]-sum(mwL[mwj][mwk]*mwU[mwk][mwi],mwk,0,mwi-1))/mwU[mwi][mwi]); }
    }
  }
  if (mwarret>0) { return [["_texte","pivot nul au niveau "+string(mwarret)+" : utiliser decompositionLU"]]; }
  return [concat(["_matrice"],mwL),concat(["_matrice"],mwU)];
}
//---- decompositionQR(A) : [Q, R] avec A = Q.R (Gram-Schmidt) ; arrêt si les colonnes sont liées
mwdecompositionQR(mwA):={ local mwn,mwp,mwQ,mwR,mwa,mwv,mwnv,mwi,mwj,mwk;
  mwA:=mwsanstag(mwA);
  if (!mwestmatrice(mwA)) { return [["_texte","l'argument doit etre une matrice"]]; }
  mwn:=size(mwA); mwp:=size(mwA[0]);
  if (mwp>mwn) { return [["_texte","il faut au moins autant de lignes que de colonnes"]]; }
  mwQ:=mwzeromatrix(mwn,mwp); mwR:=mwzeromatrix(mwp,mwp);
  for (mwj:=0;mwj<mwp;mwj++) {
    mwa:=mwcolonne(mwA,mwj); mwv:=mwa;
    for (mwi:=0;mwi<mwj;mwi++) {
      mwR[mwi][mwj]:=simplify(sum(mwQ[mwk][mwi]*mwa[mwk],mwk,0,mwn-1));
      mwv:=mwv-mwR[mwi][mwj]*mwcolonne(mwQ,mwi);
    }
    mwnv:=simplify(sqrt(normal(sum(mwv[mwk]^2,mwk,0,mwn-1))));
    if (mwpresquenul(mwnv,sqrt(sum(mwa[mwk]^2,mwk,0,mwn-1)))) { return ["_texte","colonnes liees : pas de decomposition QR"]; }
    mwR[mwj][mwj]:=mwnv;
    for (mwk:=0;mwk<mwn;mwk++) { mwQ[mwk][mwj]:=simplify(mwv[mwk]/mwnv); }
  }
  return [concat(["_matrice"],mwQ),concat(["_matrice"],mwR)];
}
//==== STATISTIQUES : EFFECTIFS, CLASSES (listes.mac) ====
//---- valeurs distinctes d'une liste, rangées dans l'ordre croissant
mwdistincts(mwL):={ local mwU,mwe;
  mwU:=[]; for mwe in mwL do if (member(mwe,mwU)==0) { mwU:=append(mwU,mwe); } od;
  return sort(mwU);
}
//---- nombre d'apparitions de v dans L
mwnbfois(mwL,mwv):={ local mwn,mwe; mwn:=0; for mwe in mwL do if (mwe==mwv) { mwn:=mwn+1; } od; return mwn; }
//---- effectifs(liste) : matrice [valeur, effectif, effectif cumulé]
mweffectifs(mwL):={ local mwU,mwM,mws,mwc,mwu;
  mwL:=mwsanstag(mwL);
  if (type(mwL)!=vector or size(mwL)==0) { return ["_texte","effectifs : une liste de valeurs est attendue"]; }
  mwU:=mwdistincts(mwL); mwM:=[]; mws:=0;
  for mwu in mwU do mwc:=mwnbfois(mwL,mwu); mws:=mws+mwc; mwM:=append(mwM,[mwu,mwc,mws]); od;
  return concat(["_matrice"],mwM);
}
//---- moyenne(L), moyenne(L, effectifs), moyenne(a,b,c…), moyenne(M) (descriptive.mac) : M à deux lignes (valeurs, effectifs) ou deux colonnes
mwmoypond(mwx,mww):={ local mwk; return normal(sum(mwx[mwk]*mww[mwk],mwk,0,size(mwx)-1)/sum(mww)); }
//---- mwestmat : liste de listes de même longueur
mwestmat(mwM):={ local mwl; if (type(mwM)!=vector or size(mwM)==0) { return false; } for mwl in mwM do if (type(mwl)!=vector or size(mwl)!=size(mwM[0])) { return false; } od; return true; }
//---- moyenne
mwmoyenne:=proc() local mwA,mwM,mwj;
  mwA:=mwsanstag(tail(args));
  if (size(mwA)==0) { return ["_texte","moyenne : donner une liste de valeurs, par exemple moyenne([12,15,9])"]; }
  if (size(mwA)>1 and type(mwA[0])!=vector) { return normal(sum(mwA)/size(mwA)); }
  if (size(mwA)==1 and mwestmat(mwA[0])) {
    mwM:=mwA[0];
    if (size(mwM)==2) { return mwmoypond(mwM[0],mwM[1]); }
    if (size(mwM)>2 and size(mwM[0])==2) { mwM:=transpose(mwM); return mwmoypond(mwM[0],mwM[1]); }
    mwM:=transpose(mwM); return [seq(normal(sum(mwM[mwj])/size(mwM[mwj])),mwj,0,size(mwM)-1)];
  }
  if (size(mwA)>=2) { return mwmoypond(mwA[0],mwA[1]); }
  return normal(sum(mwA[0])/size(mwA[0]));
end
//---- variance(L), variance(L, effectifs), variance(M) ; dernier argument 1 (ou rien) : population, 2 : échantillon (n/(n-1), n effectif total)
mwvariance:=proc() local mwA,mwo,mwx,mww,mwm,mwv,mwM,mwk;
  mwA:=mwsanstag(tail(args)); mwo:=1;
  if (size(mwA)==0) { return ["_texte","variance : donner une liste de valeurs, par exemple variance([12,15,9],1)"]; }
  if (size(mwA)>1 and type(mwA[size(mwA)-1])!=vector) { mwo:=mwA[size(mwA)-1]; mwA:=mwA[0..size(mwA)-2]; }
  if (mwestmat(mwA[0]) and size(mwA)==1 and type(mwA[0][0])==vector) {
    mwM:=mwA[0]; if (size(mwM)>2) { mwM:=transpose(mwM); } mwx:=mwM[0]; mww:=mwM[1];
  } else { mwx:=mwA[0]; if (size(mwA)>=2) { mww:=mwA[1]; } else { mww:=seq(1,size(mwx)); } }
  mwm:=sum(mww);
  mwv:=normal(sum(mwx[mwk]^2*mww[mwk],mwk,0,size(mwx)-1)/mwm-(sum(mwx[mwk]*mww[mwk],mwk,0,size(mwx)-1)/mwm)^2);
  if (mwo==1) { return mwv; } return normal(mwm/(mwm-1)*mwv);
end
//---- ecarttype : racine carrée de la variance (mêmes arguments)
mwecarttype:=proc() return normal(sqrt(mwvariance(op(tail(args))))); end
//---- frequences(liste) : matrice [valeur, fréquence, fréquence cumulée], arrondies au centième
mwfrequences(mwL):={ local mwM,mwn,mwR,mwl;
  mwL:=mwsanstag(mwL);
  if (type(mwL)!=vector or size(mwL)==0) { return ["_texte","frequences : une liste de valeurs est attendue"]; }
  mwM:=tail(mweffectifs(mwL)); mwn:=size(mwL); mwR:=[];
  for mwl in mwM do mwR:=append(mwR,[mwl[0],evalf(round(mwl[1]/mwn*100)/100),evalf(round(mwl[2]/mwn*100)/100)]); od;
  return concat(["_matrice"],mwR);
}
//---- numéro de la classe de x (bornes b0 < b1 < … ; la dernière classe contient sa borne supérieure), -1 sinon
mwnumclasse(mwx,mwB):={ local mwi,mwn; mwn:=size(mwB)-1;
  for (mwi:=0;mwi<mwn;mwi++) { if ((mwx>=mwB[mwi] and mwx<mwB[mwi+1]) or (mwi==mwn-1 and mwx==mwB[mwi+1])) { return mwi; } }
  return -1;
}
//---- vérification des bornes : croissantes, de la plus petite à la plus grande valeur de L
mwbornesok(mwL,mwB):={ local mwi;
  if (type(mwB)!=vector or size(mwB)<2) { return false; }
  for (mwi:=0;mwi<size(mwB)-1;mwi++) { if (!(mwB[mwi]<mwB[mwi+1])) { return false; } }
  return mwB[0]==min(mwL) and mwB[size(mwB)-1]==max(mwL);
}
//---- classes(L, bornes) : matrice [borne inf, borne sup, effectif, fréquence]
mwclasses(mwL,mwB):={ local mwn,mwE,mwx,mwi,mwR,mwN;
  mwL:=mwsanstag(mwL);
  if (!mwbornesok(mwL,mwB)) { return ["_texte","classes : les bornes doivent etre croissantes, de la plus petite a la plus grande valeur"]; }
  mwn:=size(mwB)-1; mwE:=seq(0,mwi,1,mwn); mwN:=size(mwL);
  for mwx in mwL do mwi:=mwnumclasse(mwx,mwB); if (mwi>=0) { mwE[mwi]:=mwE[mwi]+1; } od;
  mwR:=[]; for (mwi:=0;mwi<mwn;mwi++) { mwR:=append(mwR,[mwB[mwi],mwB[mwi+1],mwE[mwi],evalf(round(mwE[mwi]/mwN*100)/100)]); }
  return concat(["_matrice"],mwR);
}
//---- partitionparclasses(L, bornes) : une liste de valeurs par classe, dans l'ordre de L
mwpartitionparclasses(mwL,mwB):={ local mwn,mwS,mwx,mwi;
  mwL:=mwsanstag(mwL);
  if (!mwbornesok(mwL,mwB)) { return ["_texte","partitionparclasses : les bornes doivent etre croissantes, de la plus petite a la plus grande valeur"]; }
  mwn:=size(mwB)-1; mwS:=[]; for (mwi:=0;mwi<mwn;mwi++) { mwS:=append(mwS,[]); }
  for mwx in mwL do mwi:=mwnumclasse(mwx,mwB); if (mwi>=0) { mwS[mwi]:=append(mwS[mwi],mwx); } od;
  return mwS;
}
//==== ÉLIMINATION ET FACTORISATION (systèmes.mac, polynomes.mac) ====
//---- polynôme d'une équation (numérateur si fraction) ; "non" si ce n'est pas un polynôme en V
mwelpoly(mwe,mwV):={ local mwc,mwv;
  if (type(mwe)==expression and sommet(mwe)=='=') { mwe:=left(mwe)-right(mwe); }
  mwe:=numer(normal(mwe));
  for mwc in coeffs(mwe,mwV) do for mwv in mwV do if (contains(lname(mwc),mwv)>0) { return "non"; } od; od;
  return expand(mwe);
}
//---- coefficient dominant pour l'ordre lexicographique de V
mwelcoefdom(mwq,mwV):={ local mwv; for mwv in mwV do if (contains(lname(mwq),mwv)>0) { mwq:=coeff(mwq,mwv,degree(mwq,mwv)); } od; return mwq; }
//---- coefficient « négatif » : nombre négatif, ou premier coefficient numérique négatif
mwelnegatif(mwc):={ local mwL;
  mwc:=expand(mwc);
  if (lname(mwc)==[]) { return evalf(mwc)<0; }
  mwL:=coeffs(mwc,lname(mwc)); if (size(mwL)==0) { return false; }
  if (lname(mwL[0])==[]) { return evalf(mwL[0])<0; }
  return false;
}
//---- coefficients entiers sans facteur commun, coefficient dominant positif
mwelpropre(mwq,mwV):={ local mwg;
  mwq:=numer(normal(mwq)); mwg:=gcd(coeffs(mwq,mwV)); if (mwg!=0) { mwq:=normal(mwq/mwg); }
  if (mwelnegatif(mwelcoefdom(mwq,mwV))) { mwq:=-mwq; }
  return expand(mwq);
}
//---- clé de rangement : première variable présente la plus loin, puis nombre de variables, puis degré
mwelcle(mwq,mwV):={ local mwi,mwp,mwn,mwd;
  mwp:=size(mwV)+1; mwn:=0; mwd:=0;
  for (mwi:=size(mwV)-1;mwi>=0;mwi--) { if (contains(lname(mwq),mwV[mwi])>0) { mwp:=mwi+1; mwn:=mwn+1; mwd:=max(mwd,degree(mwq,mwV[mwi])); } }
  return [-mwp,mwn,mwd];
}
//----
mwelavant(mwa,mwb):={ if (mwa[0]!=mwb[0]) { return mwa[0]<mwb[0]; } if (mwa[1]!=mwb[1]) { return mwa[1]<mwb[1]; } return mwa[2]<mwb[2]; }
//---- eliminer([équations], [variables]) ou eliminer([équations], [variables], k)
mweliminer:=proc() local mwA,mwL,mwV,mwk,mwP,mwe,mwp,mwG,mwH,mwg,mwi,mwj,mwt,mwbon,mwv;
  mwA:=tail(args);
  if (size(mwA)<2 or size(mwA)>3) { return ["_texte","eliminer : utiliser eliminer([equations], [variables])"]; }
  mwL:=mwA[0]; mwV:=mwA[1]; if (type(mwL)!=vector) { mwL:=[mwL]; } if (type(mwV)!=vector) { mwV:=[mwV]; }
  mwk:=0; if (size(mwA)==3) { mwk:=mwA[2]; }
  if (type(mwk)!=integer or mwk<0 or mwk>size(mwV)) { return ["_texte","eliminer : le troisieme argument doit etre un entier entre 0 et le nombre de variables"]; }
  mwP:=[];
  for mwe in mwL do mwp:=mwelpoly(mwe,mwV); if (mwp=="non") { return ["_texte","eliminer : ce n'est pas un systeme polynomial"]; } if (mwp!=0) { mwP:=append(mwP,mwp); } od;
  if (size(mwP)==0) { return []; }
  // système incompatible (vérifié dans l'ordre par défaut, plus sûr dans cette version de Giac)
  if (gbasis(mwP,mwV)==[1]) { return ["_texte","systeme incompatible : aucune solution"]; }
  mwG:=gbasis(mwP,mwV,plex);
  mwH:=[];
  for mwg in mwG do
    mwbon:=true; for (mwi:=0;mwi<mwk;mwi++) { if (contains(lname(mwg),mwV[mwi])>0) { mwbon:=false; } }
    if (mwbon) { mwH:=append(mwH,mwelpropre(mwg,mwV)); }
  od;
  // tri par insertion selon la clé
  for (mwi:=1;mwi<size(mwH);mwi++) { mwj:=mwi;
    while (mwj>0 and mwelavant(mwelcle(mwH[mwj],mwV),mwelcle(mwH[mwj-1],mwV))) { mwt:=mwH[mwj]; mwH[mwj]:=mwH[mwj-1]; mwH[mwj-1]:=mwt; mwj:=mwj-1; }
  }
  // paramètres : une équation du premier degré en sa variable principale (coefficient sans inconnue)
  // est reportée dans les suivantes, comme le fait Maxima (calcul générique)
  for (mwi:=0;mwi<size(mwH);mwi++) {
    mwv:=0; for (mwj:=0;mwj<size(mwV);mwj++) { if (mwv==0 and contains(lname(mwH[mwi]),mwV[mwj])>0) { mwv:=mwV[mwj]; } }
    if (mwv!=0 and degree(mwH[mwi],mwv)==1) {
      mwt:=coeff(mwH[mwi],mwv,1); mwbon:=true; for mwg in mwV do if (contains(lname(mwt),mwg)>0) { mwbon:=false; } od;
      if (mwbon) { for (mwj:=mwi+1;mwj<size(mwH);mwj++) { if (contains(lname(mwH[mwj]),mwv)>0) {
        mwH[mwj]:=mwelpropre(subst(mwH[mwj],mwv=normal(-coeff(mwH[mwi],mwv,0)/mwt)),mwV); } } }
    }
  }
  mwG:=[]; for (mwi:=0;mwi<size(mwH);mwi++) { mwG:=append(mwG,mwH[mwi]=0); }
  return mwG;
end
//---- fraction p/q (q <= 60) égale à r à 1e-9 près, ou -1
mwfzrat(mwr):={ local mwq,mwp;
  for (mwq:=1;mwq<=60;mwq++) { mwp:=round(mwr*mwq); if (abs(mwr-mwp/mwq)<1e-9) { return mwp/mwq; } }
  return -1;
}
//---- angle ramené dans [0, pi]
mwfzangle(mwa):={ mwa:=mwa-2*pi*floor(evalf(mwa/(2*pi))); if (evalf(mwa)>evalf(pi)) { mwa:=2*pi-mwa; } return normal(mwa); }
//---- un facteur irréductible sur Q, écrit dans R : radicaux (degré 2), Viète (degré 3), cosinus d'angles rationnels
mwfzfacteur(mwf,mwx):={ local mwd,mwc,mwa,mwb,mwcc,mwD,mwR,mwz,mwres,mwang,mwp,mwq,mwm,mwth,mwk,mwok,mwT;
  mwd:=degree(mwf,mwx);
  if (mwd<=1) { return mwf; }
  if (size(lname(mwf))>1) { return mwf; }
  mwc:=lcoeff(mwf,mwx);
  if (mwd==2) {
    mwa:=mwc; mwb:=coeff(mwf,mwx,1); mwcc:=coeff(mwf,mwx,0); mwD:=mwb^2-4*mwa*mwcc;
    if (evalf(mwD)<0) { return mwf; }
    return mwc*(mwx-simplify((-mwb+sqrt(mwD))/(2*mwa)))*(mwx-simplify((-mwb-sqrt(mwD))/(2*mwa)));
  }
  // cosinus d'angles rationnels : racines réelles 2cos(p.pi/q), racines complexes de module 1
  mwR:=proot(mwf); mwres:=mwc; mwok:=true;
  for mwz in mwR do
    if (abs(im(mwz))<1e-8) {
      if (abs(re(mwz))>2+1e-9) { mwok:=false; break; }
      mwp:=mwfzrat(evalf(acos(max(-1,min(1,re(mwz)/2)))/pi)); if (mwp<0) { mwok:=false; break; }
      mwres:=mwres*(mwx-2*cos(mwp*pi));
    } else { if (im(mwz)>0) {
      if (abs(abs(mwz)-1)>1e-8) { mwok:=false; break; }
      mwp:=mwfzrat(evalf(arg(mwz)/pi)); if (mwp<0) { mwok:=false; break; }
      mwres:=mwres*(mwx^2-2*cos(mwp*pi)*mwx+1);
    } }
  od;
  if (mwok) { return mwres; }
  // degré 3 à trois racines réelles : méthode de Viète
  if (mwd==3) {
    mwa:=coeff(mwf,mwx,2)/mwc; mwb:=coeff(mwf,mwx,1)/mwc; mwcc:=coeff(mwf,mwx,0)/mwc;
    mwp:=mwb-mwa^2/3; mwq:=2*mwa^3/27-mwa*mwb/3+mwcc;
    if (evalf(4*mwp^3+27*mwq^2)<0) {
      mwm:=simplify(2*sqrt(-mwp/3)); mwth:=acos(simplify(3*mwq/(2*mwp)*sqrt(-3/mwp)));
      mwres:=mwc;
      for (mwk:=0;mwk<3;mwk++) { mwang:=mwfzangle(mwth/3-2*mwk*pi/3); mwT:=-mwa/3; mwres:=mwres*(mwx-(mwT+mwm*cos(mwang))); }
      return mwres;
    }
  }
  return mwf;
}
//---- factorisation en t=e^x (fz_exp de polynomes.mac) : e^(2x)+2+e^(-2x) -> (e^x+e^-x)^2
mwfzexp(mwP,mwx):={ local mwQ,mwN,mwD,mwm,mwk,mwc,mwL,mwF,mwi,mwr,mwj,mwR,mwI,mwd,mwu,mwv,mwok,mwres,mwq;
  mwQ:=simplify(subst(mwP,mwx=ln(mwt)));
  if (!has(mwQ,mwt) or has(mwQ,mwx)) { return undef; }
  mwN:=numer(mwQ); mwD:=denom(mwQ);
  if (!is_polynomial(mwN,mwt) or !is_polynomial(mwD,mwt)) { return undef; }
  mwm:=degree(mwD,mwt);
  if (ldegree(mwD,mwt)!=mwm) { return undef; }
  mwc:=1/normal(mwD/mwt^mwm); mwk:=-mwm; mwL:=[];
  mwF:=factors(mwN);
  for (mwi:=0;mwi<size(mwF);mwi:=mwi+2) {
    mwr:=mwF[mwi]; mwj:=mwF[mwi+1];
    if (!has(mwr,mwt)) { mwc:=mwc*mwr^mwj; } else { if (mwr==mwt) { mwk:=mwk+mwj; } else { mwL:=append(mwL,[mwr,mwj]); } }
  }
  mwR:=[]; mwI:=[];
  for (mwi:=0;mwi<size(mwL);mwi++) {
    mwu:=mwL[mwi]; mwd:=degree(mwu[0],mwt);
    if (mwk<0 and even(mwd) and mwd/2*mwu[1]<=-mwk) { mwk:=mwk+mwd/2*mwu[1]; mwR:=append(mwR,[expand(mwu[0]/mwt^(mwd/2)),mwu[1]]); }
    else { if (even(mwd) or mwk>=0) { mwR:=append(mwR,mwu); } else { mwI:=append(mwI,mwu); } }
  }
  while (size(mwI)>0) {
    mwu:=mwI[0]; mwI:=tail(mwI); mwok:=false;
    for (mwq:=0;mwq<size(mwI);mwq++) {
      mwv:=mwI[mwq];
      if (!mwok and mwv[1]==mwu[1] and (degree(mwu[0],mwt)+degree(mwv[0],mwt))/2*mwu[1]<=-mwk) {
        mwok:=true; mwd:=(degree(mwu[0],mwt)+degree(mwv[0],mwt))/2; mwk:=mwk+mwd*mwu[1];
        mwR:=append(mwR,[expand(mwu[0]*mwv[0]/mwt^mwd),mwu[1]]); mwI:=suppress(mwI,mwq); mwq:=size(mwI);
      }
    }
    if (!mwok) { mwR:=append(mwR,mwu); }
  }
  mwres:=mwc;
  if (mwk!=0) { mwres:=mwres*exp(mwk*mwx); }
  for (mwi:=0;mwi<size(mwR);mwi++) { mwres:=mwres*lin(subst(mwR[mwi][0],mwt=exp(mwx)))^mwR[mwi][1]; }
  return mwres;
}
//---- factoriser(P) ou factoriser(P, x) : factorisation dans R
mwfactoriser:=proc() local mwA,mwP,mwx,mwF,mwres,mwi,mwN;
  mwA:=tail(args);
  if (size(mwA)<1 or size(mwA)>2) { return ["_texte","factoriser : utiliser factoriser(P) ou factoriser(P, x)"]; }
  mwP:=mwA[0];
  if (size(mwA)==2) { mwx:=mwA[1]; } else {
    mwN:=lname(mwP);
    if (size(mwN)==0) { return mwP; }
    if (size(mwN)>1) { return ["_texte","factoriser : preciser la variable, par exemple factoriser(P, x)"]; }
    mwx:=mwN[0];
  }
  mwres:=mwfzexp(mwP,mwx); if (mwres!=undef) { return mwres; }
  mwF:=factors(mwP); mwres:=1;
  for (mwi:=0;mwi<size(mwF);mwi:=mwi+2) { mwres:=mwres*mwfzfacteur(mwF[mwi],mwx)^mwF[mwi+1]; }
  return mwres;
end
//==== TRANSFORMATIONS AFFINES (geometrie.mac) : translation, affinite, similitude ====
//---- vecteur colonne ou liste -> liste
mwtransfoliste(mwv):={ if (mwestmat(mwv)) { return map(mwv,mwr->mwr[0]); } return mwv; }
//---- mise en forme d'une équation image (transfo_affine) : forme canonique pour un cercle ou une sphère
mwtransfoforme(mwe,mwdim):={ local mwE,mwa2,mwv,mwc;
  if (type(mwe)==vector) { return map(mwe,mwq->mwtransfoforme(mwq,mwdim)); }
  mwE:=expand(numer(normal(normal(mwexpr(mwe)))));
  mwa2:=coeff(mwE,x,2);
  if (mwa2!=0 and coeff(mwE,y,2)==mwa2 and coeff(coeff(mwE,x,1),y,1)==0
      and (mwdim==2 or (coeff(mwE,z,2)==mwa2 and coeff(coeff(mwE,x,1),z,1)==0 and coeff(coeff(mwE,y,1),z,1)==0))) {
    return mwformecanoniqueeq(mwE);
  }
  for mwv in [x,y,z] do
    if (member(mwv,lname(mwE))>0) {
      mwc:=content(mwE,mwv);
      if (type(lcoeff(mwE,mwv))==integer or type(lcoeff(mwE,mwv))==rational) { if (lcoeff(mwE,mwv)<0) { mwc:=-mwc; } }
      if (mwc!=0) { mwE:=normal(mwE/mwc); }
    }
  od;
  return expand(mwE)=0;
}
//---- transfo_affine (geometrie.mac) : image de l'objet par M -> A.M + b
mwtransfoaffine(mwo,mwA,mwb):={ local mwdim,mwV,mwI,mwimg;
  mwdim:=size(mwb);
  if (mwdim==3) { mwV:=[x,y,z]; } else { mwV:=[x,y]; }
  mwimg:=mwP->normal(mwA*mwP+mwb);
  if (mwestmat(mwo) and size(mwo[0])==1) { return normal(mwA*mwo); }
  if (mwestmat(mwo)) { return map(mwo,mwimg); }
  if (mwobjetpoint(mwo)) {
    if (size(mwo)!=mwdim) { error("Le point n'a pas la bonne dimension ("+mwdim+" coordonnées attendues)."); }
    return mwimg(mwo);
  }
  mwI:=normal(inv(mwA)*(mwV-mwb));
  return mwtransfoforme(subst(mwo,mwV,mwI),mwdim);
}
//---- dimension d'un objet (transfo_dimension)
mwtransfodim(mwo):={
  if (mwestmat(mwo) and size(mwo[0])==1) { return size(mwo); }
  if (mwestmat(mwo)) { return size(mwo[0]); }
  if (mwobjetpoint(mwo) and size(mwo)>0) { return size(mwo); }
  if (member(z,lname(mwo))>0) { return 3; }
  return 2;
}
//---- translation (geometrie.mac) : translation(objet, u)
mwtranslation(mwo,mwu):={ local mww,mwd;
  mww:=mwtransfoliste(mwu); mwd:=size(mww);
  if (mwd!=2 and mwd!=3) { error("translation : le vecteur doit avoir 2 ou 3 coordonnées."); }
  return mwtransfoaffine(mwo,idn(mwd),mww);
}
//---- équation linéaire -> [vecteur normal, constante] (a.X = c)
mwtransfolin(mweq,mwvars):={ local mwex,mwn,mwc;
  mwex:=expand(mwexpr(mweq));
  mwn:=map(mwvars,mwv->diff(mwex,mwv));
  mwc:=-subst(mwex,mwvars,map(mwvars,mwv->0));
  if (size(lname(mwn) intersect mwvars)>0) { error("Équation non linéaire : "+mweq); }
  return [mwn,mwc];
}
//---- affinite (geometrie.mac) : affinite(objet, base, k [, direction])
mwaffinite:=proc() local mwA,mwo,mwbase,mwk,mwdir,mwdim,mwvars,mwe,mwa,mwc,mwd,mwm1,mwm2,mwad,mwM,mwb;
  mwA:=tail(args);
  if (size(mwA)<3 or size(mwA)>4) { error("affinite(objet, base, k) ou affinite(objet, base, k, direction)"); }
  mwo:=mwA[0]; mwbase:=mwA[1]; mwk:=mwA[2];
  if (size(mwA)==4) { mwdir:=mwA[3]; } else { mwdir:=0; }
  if (mwk==0) { error("affinite : rapport nul, c'est une projection (utiliser projection)."); }
  mwdim:=mwtransfodim(mwo);
  if (member(z,lname(mwo))>0 or member(z,lname(mwbase))>0 or member(z,lname(mwdir))>0 or (mwestmat(mwdir) and size(mwdir)==3)) { mwdim:=3; }
  if (mwdim==3) { mwvars:=[x,y,z]; } else { mwvars:=[x,y]; }
  if (type(mwbase)==vector) { error("affinite : la base est une droite du plan ou un plan de l'espace (une seule équation)."); }
  mwe:=mwtransfolin(mwbase,mwvars); mwa:=mwe[0]; mwc:=mwe[1];
  if (normal(mwpsl(mwa,mwa))==0) { error("Base invalide."); }
  if (mwdir==0) { mwd:=mwa; }
  else { if (mwestmat(mwdir)) { mwd:=mwtransfoliste(mwdir); }
  else { if (type(mwdir)==vector and size(mwdir)==2) {
    mwm1:=mwtransfolin(mwdir[0],[x,y,z])[0]; mwm2:=mwtransfolin(mwdir[1],[x,y,z])[0]; mwd:=cross(mwm1,mwm2);
  } else { if (mwdim==2) { mwm1:=mwtransfolin(mwdir,mwvars)[0]; mwd:=[-mwm1[1],mwm1[0]]; }
  else { error("Direction invalide : vecteur colonne ou droite."); } } } }
  if (size(mwd)!=mwdim) { error("Direction de mauvaise dimension."); }
  mwad:=normal(mwpsl(mwa,mwd));
  if (mwad==0) { error("La direction est parallèle à la base."); }
  mwM:=idn(mwdim)-(1-mwk)/mwad*tran([mwd])*[mwa];
  mwb:=(1-mwk)*mwc/mwad*mwd;
  return mwtransfoaffine(mwo,mwM,mwb);
end
//---- équation « nettoyée » (projection, geometrie.mac nettoyer_eq) : numérateur développé = 0
mwprojeq(mwe):={ return expand(numer(normal(mwexpr(mwe))))=0; }
//---- projection (geometrie.mac) : projection(objet, base) orthogonale, projection(objet, base, direction) oblique
// p(M) = M - (a.M - c)/(a.d) d, où a.X = c est l'équation de la base (d = a pour la projection orthogonale)
mwprojection:=proc() local mwA,mwo,mwbase,mwdir,mwdim,mwvars,mwe,mwa,mwc,mwd,mwm1,mwm2,mwad,mwpt,mwV,mwn1,mwn2,mwc1,mwc2,mwQ;
  mwA:=tail(args);
  if (size(mwA)<2 or size(mwA)>3) { error("projection(objet, base) ou projection(objet, base, direction)"); }
  mwo:=mwA[0]; mwbase:=mwA[1];
  if (size(mwA)==3) { mwdir:=mwA[2]; } else { mwdir:=0; }
  mwdim:=mwtransfodim(mwo);
  if (member(z,lname(mwo))>0 or member(z,lname(mwbase))>0 or member(z,lname(mwdir))>0 or (mwestmat(mwdir) and size(mwdir)==3)) { mwdim:=3; }
  if (mwdim==3) { mwvars:=[x,y,z]; } else { mwvars:=[x,y]; }
  if (type(mwbase)==vector) { error("projection : la base est une droite du plan ou un plan de l'espace (une seule équation)."); }
  mwe:=mwtransfolin(mwbase,mwvars); mwa:=mwe[0]; mwc:=mwe[1];
  if (normal(mwpsl(mwa,mwa))==0) { error("Base invalide."); }
  if (mwdir==0) { mwd:=mwa; }
  else { if (mwestmat(mwdir)) { mwd:=mwtransfoliste(mwdir); }
  else { if (type(mwdir)==vector and size(mwdir)==2) {
    mwm1:=mwtransfolin(mwdir[0],[x,y,z])[0]; mwm2:=mwtransfolin(mwdir[1],[x,y,z])[0]; mwd:=cross(mwm1,mwm2);
  } else { if (mwdim==2) { mwm1:=mwtransfolin(mwdir,mwvars)[0]; mwd:=[-mwm1[1],mwm1[0]]; }
  else { error("Direction invalide : vecteur colonne ou droite."); } } } }
  if (size(mwd)!=mwdim) { error("Direction de mauvaise dimension."); }
  mwad:=normal(mwpsl(mwa,mwd));
  if (mwad==0) { error("La direction est parallèle à la base."); }
  mwpt:=mwM->normal(mwM-(mwpsl(mwa,mwM)-mwc)/mwad*mwd);
  // vecteur (colonne) : la partie linéaire seulement
  if (mwestmat(mwo) and size(mwo[0])==1) { mwV:=mwtransfoliste(mwo); return tran([normal(mwV-mwpsl(mwa,mwV)/mwad*mwd)]); }
  // liste de points
  if (mwestmat(mwo)) { return map(mwo,mwpt); }
  // point (éventuellement paramétré, ex. [cos(t),sin(t)])
  if (mwobjetpoint(mwo)) {
    if (size(mwo)!=mwdim) { error("Le point n'a pas la bonne dimension ("+mwdim+" coordonnées attendues)."); }
    return mwpt(mwo);
  }
  // droite de l'espace [eq1, eq2]
  if (type(mwo)==vector and size(mwo)==2 and mwdim==3) {
    mwe:=mwtransfolin(mwo[0],mwvars); mwn1:=mwe[0]; mwc1:=mwe[1];
    mwe:=mwtransfolin(mwo[1],mwvars); mwn2:=mwe[0]; mwc2:=mwe[1];
    // plan contenant la droite et parallèle à d : (n2.d) E1 - (n1.d) E2 = 0
    mwQ:=expand(mwpsl(mwn2,mwd)*(mwpsl(mwn1,mwvars)-mwc1)-mwpsl(mwn1,mwd)*(mwpsl(mwn2,mwvars)-mwc2));
    if (mwQ==0) { return linsolve([mwpsl(mwn1,mwvars)=mwc1,mwpsl(mwn2,mwvars)=mwc2,mwpsl(mwa,mwvars)=mwc],mwvars); }
    return [mwprojeq(mwQ),mwprojeq(mwbase)];
  }
  if (type(mwo)==vector) { error("projection : objet non reconnu (point, liste de points, vecteur, droite ou plan)."); }
  // une seule équation linéaire : droite du plan ou plan de l'espace
  mwe:=mwtransfolin(mwo,mwvars); mwn1:=mwe[0]; mwc1:=mwe[1];
  if (normal(mwpsl(mwn1,mwd))!=0) { return mwprojeq(mwbase); }
  if (mwdim==2) { return linsolve([mwpsl(mwn1,mwvars)=mwc1,mwpsl(mwa,mwvars)=mwc],mwvars); }
  return [mwprojeq(mwo),mwprojeq(mwbase)];
end
//---- reflexion (geometrie.mac) : reflexion(objet, miroir) orthogonale, reflexion(objet, miroir, direction) oblique
// s(M) = M - 2 (a.M - c)/(a.d) d, où a.X = c est l'équation du miroir (d = a pour la réflexion orthogonale)
// image d'une équation E(X) = 0 : E(s(X)) = 0, car s o s = identité
mwreflexion:=proc() local mwA,mwo,mwmir,mwdir,mwdim,mwvars,mwe,mwa,mwc,mwd,mwm1,mwm2,mwad,mwsym,mwV,mwS;
  mwA:=tail(args);
  if (size(mwA)<2 or size(mwA)>3) { error("reflexion(objet, miroir) ou reflexion(objet, miroir, direction)"); }
  mwo:=mwA[0]; mwmir:=mwA[1];
  if (size(mwA)==3) { mwdir:=mwA[2]; } else { mwdir:=0; }
  mwdim:=mwtransfodim(mwo);
  if (member(z,lname(mwo))>0 or member(z,lname(mwmir))>0 or member(z,lname(mwdir))>0 or (mwestmat(mwdir) and size(mwdir)==3)) { mwdim:=3; }
  if (mwdim==3) { mwvars:=[x,y,z]; } else { mwvars:=[x,y]; }
  if (type(mwmir)==vector) { error("reflexion : le miroir est une droite du plan ou un plan de l'espace (une seule équation)."); }
  mwe:=mwtransfolin(mwmir,mwvars); mwa:=mwe[0]; mwc:=mwe[1];
  if (normal(mwpsl(mwa,mwa))==0) { error("Miroir invalide."); }
  if (mwdir==0) { mwd:=mwa; }
  else { if (mwestmat(mwdir)) { mwd:=mwtransfoliste(mwdir); }
  else { if (type(mwdir)==vector and size(mwdir)==2) {
    mwm1:=mwtransfolin(mwdir[0],[x,y,z])[0]; mwm2:=mwtransfolin(mwdir[1],[x,y,z])[0]; mwd:=cross(mwm1,mwm2);
  } else { if (mwdim==2) { mwm1:=mwtransfolin(mwdir,mwvars)[0]; mwd:=[-mwm1[1],mwm1[0]]; }
  else { error("Direction invalide : vecteur colonne ou droite."); } } } }
  if (size(mwd)!=mwdim) { error("Direction de mauvaise dimension."); }
  mwad:=normal(mwpsl(mwa,mwd));
  if (mwad==0) { error("La direction est parallèle au miroir."); }
  mwsym:=mwM->normal(mwM-2*(mwpsl(mwa,mwM)-mwc)/mwad*mwd);
  // vecteur (colonne) : la partie linéaire seulement
  if (mwestmat(mwo) and size(mwo[0])==1) { mwV:=mwtransfoliste(mwo); return tran([normal(mwV-2*mwpsl(mwa,mwV)/mwad*mwd)]); }
  // liste de points
  if (mwestmat(mwo)) { return map(mwo,mwsym); }
  // point (éventuellement paramétré, ex. [cos(t),sin(t)])
  if (mwobjetpoint(mwo)) {
    if (size(mwo)!=mwdim) { error("Le point n'a pas la bonne dimension ("+mwdim+" coordonnées attendues)."); }
    return mwsym(mwo);
  }
  // équation(s) : droite, cercle, plan, sphère... ou liste d'équations
  mwS:=mwvars-2*(mwpsl(mwa,mwvars)-mwc)/mwad*mwd;
  if (type(mwo)==vector) { return map(mwo,mwe->mwprojeq(subst(mwexpr(mwe),mwvars,mwS))); }
  return mwprojeq(subst(mwexpr(mwo),mwvars,mwS));
end
//---- homothetie (geometrie.mac) : homothetie(objet, centre, k) ; point, liste de points, vecteur, droite, cercle, plan, sphère...
mwhomothetie(mwo,mwC,mwk):={ local mwdim;
  if (!mwobjetpoint(mwC)) { error("homothetie : le centre est un point, ex. [1, 2]."); }
  mwdim:=size(mwC);
  if (mwdim!=2 and mwdim!=3) { error("homothetie : le centre doit avoir 2 ou 3 coordonnées."); }
  if (normal(mwk)==0) { error("homothetie : le rapport doit être non nul."); }
  return mwtransfoaffine(mwo,mwk*idn(mwdim),normal((1-mwk)*mwC));
}
//---- similitude (geometrie.mac) : similitude(objet, centre, k, angle [, point de l'axe (plan) ou vecteur axe (espace)])
mwsimilitude:=proc() local mwA,mwn,mwo,mwC,mwk,mwt,mwdim,mwR,mww,mwS,mwu,mwnu,mwM;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn<4 or mwn>5) { error("similitude(objet, centre, k, angle) ou similitude(objet, centre, k, angle, point ou axe)"); }
  mwo:=mwA[0]; mwC:=mwA[1]; mwk:=mwA[2]; mwt:=mwA[3];
  if (!mwobjetpoint(mwC)) { error("similitude : le centre est un point, ex. [1, 2]."); }
  mwdim:=size(mwC);
  if (mwk==0) { error("similitude : le rapport doit être non nul."); }
  if (mwdim==2) {
    mwR:=[[cos(mwt),-sin(mwt)],[sin(mwt),cos(mwt)]];
    if (mwn==5) {
      mww:=mwtransfoliste(mwA[4])-mwC;
      if (normal(mwpsl(mww,mww))==0) { error("similitude : le point de l'axe doit être différent du centre."); }
      mwS:=2/mwpsl(mww,mww)*tran([mww])*[mww]-idn(2);
      mwR:=mwR*mwS;
    }
  } else { if (mwdim==3) {
    if (mwn!=5) { error("similitude dans l'espace : préciser l'axe de rotation par un vecteur, ex. similitude(M, centre, k, angle, vecteur(0,0,1))."); }
    mwu:=mwtransfoliste(mwA[4]);
    if (size(mwu)!=3) { error("similitude : l'axe doit être un vecteur de l'espace."); }
    mwnu:=sqrt(mwpsl(mwu,mwu));
    if (normal(mwnu)==0) { error("similitude : vecteur d'axe nul."); }
    mwu:=mwu/mwnu;
    mwR:=cos(mwt)*idn(3)+sin(mwt)*[[0,-mwu[2],mwu[1]],[mwu[2],0,-mwu[0]],[-mwu[1],mwu[0],0]]+(1-cos(mwt))*tran([mwu])*[mwu];
  } else { error("similitude : le centre doit avoir 2 ou 3 coordonnées."); } }
  mwM:=normal(mwk*mwR);
  return mwtransfoaffine(mwo,mwM,normal(mwC-mwM*mwC));
end
//==== SUITES RÉCURRENTES (suites.mac) ====
//---- nom « u_n » (identifiant) pour l'affichage d'un terme
mwnomterme(mwu,mwk):={ return expr(string(mwu)+"_"+string(mwk)); }
//---- premiers termes : égalités u(k)=a, ou valeurs a, b… rangées à partir de u(1) ; renvoie [[k,a],…]
mwpremiers(mwu,mwC):={ local mwT,mwj,mwe;
  mwT:=[];
  for (mwj:=0;mwj<size(mwC);mwj++) {
    mwe:=mwC[mwj];
    if (type(mwe)==expression and sommet(mwe)=='=' and type(left(mwe))==expression and sommet(left(mwe))=='of') { mwT:=append(mwT,[op(left(mwe))[1],right(mwe)]); }
    else { mwT:=append(mwT,[mwj+1,mwe]); }
  }
  return mwT;
}
//---- relation linéaire en u(n+j) ? (rsolve fait planter le moteur sur une récurrence non linéaire, ex. u(n)^2+1)
mwlineaire(mwR,mwu,mwn):={ local mwF,mwZ,mwj,mwz,mwa,mwb,mwG;
  if (type(mwR)!=expression or sommet(mwR)!='=') { return false; }
  mwF:=left(mwR)-right(mwR); mwZ:=[];
  for (mwj:=-10;mwj<=10;mwj++) { mwz:=expr("mwzr"+string(mwj+10)); mwG:=subst(mwF,mwu(mwn+mwj)=mwz); if (mwG!=mwF) { mwF:=mwG; mwZ:=append(mwZ,mwz); } }
  if (size(mwZ)==0) { return false; }
  for mwa in mwZ do for mwb in mwZ do if (normal(diff(diff(mwF,mwa),mwb))!=0) { return false; } od; od;
  return true;
}
//---- recurrentversexplicite(relation, u, n [, premiers termes]) : forme explicite (rsolve)
mwrecurrentversexplicite:=proc() local mwA,mwR,mwu,mwn,mwC,mwT,mwE,mwr,mwt;
  mwA:=tail(args);
  if (size(mwA)<3 or size(mwA)>4) { return ["_texte","recurrentversexplicite : utiliser recurrentversexplicite(relation, u, n, [premiers termes])"]; }
  mwR:=exact(mwA[0]); mwu:=mwA[1]; mwn:=mwA[2];
  mwC:=[]; if (size(mwA)==4) { mwC:=mwA[3]; if (type(mwC)!=vector) { mwC:=[mwC]; } }
  if (!mwlineaire(mwR,mwu,mwn)) { return ["_texte","recurrentversexplicite : la relation n'est pas lineaire, pas de forme explicite trouvee par la calculatrice"]; }
  mwT:=mwpremiers(mwu,exact(mwC));
  // rsolve ne fonctionne pas avec des variables locales dans cette version de Giac : appel reconstruit en texte
  mwE:="rsolve("+string(mwR)+","+string(mwu)+"("+string(mwn)+")";
  for mwt in mwT do mwE:=mwE+","+string(mwu)+"("+string(mwt[0])+")=("+string(mwt[1])+")"; od;
  // récurrence non linéaire : rsolve échoue (« undefined ») -> message ci-dessous
  try { mwr:=expr(mwE+")"); } catch(mwerr) { mwr:=[]; }
  if (type(mwr)!=vector or size(mwr)==0 or contains(string(mwr),"seqsolve")>0 or contains(string(mwr),"rsolve(")>0) {
    return ["_texte","recurrentversexplicite : pas de forme explicite trouvee par la calculatrice (essayer dans Word, avec Maxima)"]; }
  // constante arbitraire (sans premiers termes) : K_1 plutôt que rsolve_x0
  return mwnomterme(mwu,mwn)=subst(mwr[0],rsolve_x0=expr("K_1"));
end
//---- suiterec(relation, u, n, N [, premiers termes] [, tous]) : termes calculés pas à pas
mwsuiterec:=proc() local mwA,mwR,mwu,mwn,mwN,mwC,mwtous,mwa,mwk,mwD,mwj,mwordre,mwT,mwdebut,mwm,mwv,mwS,mwt,mwidx,mwZ;
  mwA:=tail(args);
  if (size(mwA)<4 or size(mwA)>6) { return ["_texte","suiterec : utiliser suiterec(relation, u, n, terme final, [premiers termes], tous)"]; }
  mwR:=mwA[0]; mwu:=mwA[1]; mwn:=mwA[2]; mwN:=mwA[3]; mwC:=[]; mwtous:=false;
  for (mwa:=4;mwa<size(mwA);mwa++) {
    if (type(mwA[mwa])==vector) { mwC:=mwA[mwa]; }
    else { if (string(mwA[mwa])=="tous" or mwA[mwa]==1 or mwA[mwa]==true) { mwtous:=true; } }
  }
  if (type(mwN)!=integer) { return ["_texte","suiterec : le terme final doit etre un entier"]; }
  if (type(mwR)!=expression or sommet(mwR)!='=' or type(left(mwR))!=expression or sommet(left(mwR))!='of') {
    return ["_texte","suiterec : la relation doit etre une egalite, par exemple u[n+1]=2*u[n]+3"]; }
  mwk:=normal(op(left(mwR))[1]-mwn);
  if (type(mwk)!=integer) { return ["_texte","suiterec : le membre de gauche doit etre un terme de la suite, par exemple u[n+1]"]; }
  mwD:=right(mwR);
  // ordre : décalage le plus petit présent à droite (jusqu'à 10 termes en arrière)
  mwordre:=0;
  for (mwj:=mwk-1;mwj>=mwk-10;mwj--) { if (subst(mwD,mwu(mwn+mwj)=mwZ)!=mwD) { mwordre:=mwk-mwj; } }
  if (subst(mwD,mwu(mwn+mwk)=mwZ)!=mwD) { return ["_texte","suiterec : le membre de droite ne doit utiliser que des termes precedents"]; }
  mwT:=mwpremiers(mwu,mwC);
  if (size(mwT)==0) { mwdebut:=1; } else { mwdebut:=min(map(mwT,mwt->mwt[0])); }
  mwidx:=map(mwT,mwt->mwt[0]);
  for (mwj:=mwdebut;mwj<mwdebut+mwordre;mwj++) { if (member(mwj,mwidx)==0) { mwT:=append(mwT,[mwj,mwnomterme(mwu,mwj)]); mwidx:=append(mwidx,mwj); } }
  mwT:=sort(mwT,(mwp,mwq)->mwp[0]<mwq[0]);
  if (mwN<mwdebut) { return ["_texte","suiterec : le terme final est avant les premiers termes"]; }
  for (mwm:=mwdebut+mwordre;mwm<=mwN;mwm++) {
    if (member(mwm,mwidx)==0) {
      mwS:=[]; for mwt in mwT do mwS:=append(mwS,mwu(mwt[0])=mwt[1]); od;
      mwv:=expand(subst(subst(mwD,mwn=mwm-mwk),mwS));
      mwT:=append(mwT,[mwm,mwv]); mwidx:=append(mwidx,mwm);
    }
  }
  mwS:=[]; for mwt in mwT do if (mwt[0]<=mwN) { mwS:=append(mwS,mwt); } od;
  if (mwtous) { return concat(["_matrice"],mwS); }
  return mwS[size(mwS)-1][1];
end
//---- termes(relation, premiers termes, N) ; termes(relation, premiers termes, a, b) ; termes(u(n)=f(n), N) ; termes(f(n), a, b)
mwtermes:=proc() local mwplage,mwA,mwR,mwu,mwn,mwG,mwC,mwI,mwtous,mwx,mwv,mwdeb,mwfin,mwr,mwL,mwrec,mwj;
  mwA:=tail(args);
  if (size(mwA)==0) { return ["_texte","termes : utiliser termes(u[n+1]=2*u[n]+3, u[0]=1, 10) ou termes(u[n]=n^2, 0, 10)"]; }
  mwR:=mwA[0]; mwC:=[]; mwI:=[]; mwtous:=false;
  for (mwj:=1;mwj<size(mwA);mwj++) {
    mwx:=mwA[mwj];
    if (type(mwx)==vector) { mwC:=concat(mwC,mwx); }
    else { if (type(mwx)==expression and sommet(mwx)=='=') { mwC:=append(mwC,mwx); }
    else { if (type(mwx)==integer) { mwI:=append(mwI,mwx); }
    else { if (string(mwx)=="tous") { mwtous:=true; }
    else { return ["_texte","termes : apres la relation, donner les premiers termes (u[0]=1), puis le rang (10) ou deux rangs (0, 10)"]; } } } }
  }
  if (size(mwI)==0 or size(mwI)>2) { return ["_texte","termes : donner le rang du terme (10) ou les rangs du premier et du dernier terme (0, 10)"]; }
  mwrec:=false;
  if (type(mwR)==expression and sommet(mwR)=='=') {
    if (type(left(mwR))!=expression or sommet(left(mwR))!='of') { return ["_texte","termes : le membre de gauche doit etre un terme de la suite, par exemple u[n+1] ou u[n]"]; }
    mwu:=op(left(mwR))[0]; mwv:=lname(op(left(mwR))[1]);
    if (size(mwv)!=1) { return ["_texte","termes : l'indice doit s'ecrire n, n+1, n+2..."]; }
    mwn:=mwv[0]; mwG:=right(mwR);
    mwrec:=(contains(string(mwG),string(mwu)+"(")>0);
  } else {
    mwG:=mwR; mwv:=lname(mwR);
    if (contains(mwv,n)>0) { mwn:=n; } else { if (size(mwv)==1) { mwn:=mwv[0]; } else { return ["_texte","termes : ecrire le terme general en fonction de n, par exemple termes(n^2+1, 10)"]; } }
  }
  mwfin:=mwI[size(mwI)-1];
  mwplage:=(size(mwI)==2); if (mwplage) { mwdeb:=mwI[0]; } else { mwdeb:=0; }
  if (mwplage and mwdeb>mwfin) { return ["_texte","termes : le premier rang doit etre inferieur au dernier"]; }
  if (mwplage and mwfin-mwdeb>1000) { return ["_texte","termes : 1000 termes au plus dans un tableau"]; }
  if (!mwrec) {
    if (!mwplage and !mwtous) { return normal(subst(mwG,mwn=mwfin)); }
        mwL:=[]; for (mwj:=mwdeb;mwj<=mwfin;mwj++) { mwL:=append(mwL,[mwj,normal(subst(mwG,mwn=mwj))]); }
  } else {
    mwr:=mwsuiterec(mwR,mwu,mwn,mwfin,mwC,tous);
    if (type(mwr)!=vector or size(mwr)==0 or mwr[0]!="_matrice") {
      if (type(mwr)==vector and size(mwr)==2 and mwr[0]=="_texte") { return ["_texte",replace(mwr[1],"suiterec","termes")]; }
      return mwr;
    }
    mwL:=tail(mwr);
    if (mwplage) { mwL:=select(mwt->mwt[0]>=mwdeb,mwL); }
    if (!mwplage and !mwtous) { return mwL[size(mwL)-1][1]; }
  }
  if (size(mwL)==0) { return ["_texte","termes : aucun terme dans cet intervalle"]; }
  return concat(["_matrice"],mwL);
end
//==== SOMMES (suites.mac) ====
//---- écriture la plus lisible d'une somme : factorisée si c'est une fraction rationnelle, sinon la plus courte
mwecriresomme(mwr):={ local mwc,mwf,mwbest,mwrat,mwv,mws;
  mws:=string(mwr); mwrat:=(contains(mws,"^(")==0);
  for mwv in lname(mwr) do if (contains(mws,"^"+string(mwv))>0) { mwrat:=false; } od;
  mwf:=factor(mwr); mwbest:=mwr;
  for mwc in [simplify(mwr),normal(mwr),mwf] do if (size(string(mwc))<size(string(mwbest))) { mwbest:=mwc; } od;
  if (mwrat and size(string(mwf))<=1.4*size(string(mwbest))) { return mwf; }
  return mwbest;
}
//---- mwtelescope(terme, k, a, b) : somme télescopique u(k)-u(k+d) (d = 1, 2 ou 3, ln((k+1)/k) lu ln(k+1)-ln(k)) = u(a)+…+u(a+d-1)-(u(b+1)+…+u(b+d)) ; "non" sinon
mwtelescope(mwt,mwk,mwa,mwb):={ local mwt1,mwL,mwn,mwpris,mwi,mwj,mwd,mwr,mwq,mwu,mwok,mwfin,mwlim;
  mwt1:=expand(lnexpand(mwt));
  if (sommet(mwt1)!='+') { return "non"; }
  mwL:=[op(mwt1)]; mwn:=size(mwL); mwpris:=[0$mwn]; mwr:=0; mwlim:=0; mwfin:=mwb;
  if (mwb==+infinity) { mwlim:=1; mwfin:=mwtelN; }
  for mwi from 0 to mwn-1 do
    if (contains(lname(mwL[mwi]),mwk)==0) { mwpris[mwi]:=1; mwr:=mwr+mwL[mwi]*(mwfin-mwa+1); }
  od;
  for mwi from 0 to mwn-1 do
    if (mwpris[mwi]==0) {
      mwok:=0;
      for mwd from 1 to 3 do
        for mwj from 0 to mwn-1 do
          if (mwok==0 and mwj!=mwi and mwpris[mwj]==0) {
            if (normal(mwL[mwj]+subst(mwL[mwi],mwk=mwk+mwd))==0) {
              mwpris[mwi]:=1; mwpris[mwj]:=1; mwok:=1; mwu:=mwL[mwi];
              for mwq from 0 to mwd-1 do mwr:=mwr+subst(mwu,mwk=mwa+mwq)-subst(mwu,mwk=mwfin+1+mwq); od;
            }
          }
        od;
      od;
    }
  od;
  if (contains(mwpris,0)>0) { return "non"; }
  if (mwlim==1) { mwr:=limit(mwr,mwtelN,+infinity); }
  return simplify(mwr);
}
//---- sommetermes(terme, k, début, fin) : somme des termes (fin entière, littérale ou inf)
mwsommetermes:=proc() local mwA,mwt,mwk,mwa,mwb,mwr,mwq;
  mwA:=tail(args);
  if (size(mwA)!=4) { return ["_texte","sommetermes : utiliser sommetermes(terme, k, debut, fin)"]; }
  mwt:=mwA[0]; mwk:=mwA[1]; mwa:=mwA[2]; mwb:=mwA[3];
  if (type(mwk)!=identifier) { return ["_texte","sommetermes : le 2e argument est la variable de sommation, par exemple k"]; }
  if (contains(lname([mwa,mwb]),mwk)>0) { return ["_texte","sommetermes : les bornes ne doivent pas contenir la variable de sommation"]; }
  if (type(mwa)==integer and type(mwb)==integer) { if (mwb<mwa) { return 0; } return simplify(expr("sum("+string(mwt)+","+string(mwk)+","+string(mwa)+","+string(mwb)+")")); }
  // somme télescopique d'abord : exacte, et Giac se trompe parfois (somme de 1/sqrt(k)-1/sqrt(k+1) jusqu'à inf)
  mwq:=mwtelescope(mwt,mwk,mwa,mwb);
  if (mwq!="non") { if (mwq==+infinity or mwq==infinity) { return ["_texte","sommetermes : la serie diverge (somme inf)"]; } if (mwq==-infinity) { return ["_texte","sommetermes : la serie diverge (somme minf)"]; } if (mwq!=undef) { return mwecriresomme(mwq); } }
  mwr:=expr("sum("+string(mwt)+","+string(mwk)+","+string(mwa)+","+string(mwb)+")");
  if (mwb==inf or mwb==+infinity) {
    if (mwr==+infinity or mwr==-infinity or mwr==infinity) { return ["_texte","sommetermes : la serie diverge"]; }
    if (mwr==undef) { return ["_texte","sommetermes : la serie ne converge pas"]; }
  }
  if (contains(lname(mwr),mwk)>0) { return ["_texte","sommetermes : pas de forme simplifiee trouvee pour cette somme"]; }
  if (contains(string(mwr),"sum(")>0) { return ["_texte","sommetermes : pas de forme simplifiee trouvee pour cette somme"]; }
  // somme harmonique : écrite harmonic_number(n), comme Maxima
  if (contains(string(mwr),"Psi")>0 and normal(mwr-Psi(mwb+1)-euler_gamma)==0) { return expr("harmonic_number("+string(mwb)+")"); }
  return mwecriresomme(mwr);
end
//---- mwsomme : somme non calculée laissée par mwsum (Psi, euler_gamma) ; calculée dès que les bornes sont des entiers
mwsomme:=proc(mwt,mwk,mwa,mwb)
  if (type(mwa)==integer and type(mwb)==integer) { return expr("sum("+string(mwt)+","+string(mwk)+","+string(mwa)+","+string(mwb)+")"); }
  return 'mwsomme'(mwt,mwk,mwa,mwb);
end
//---- sum(terme,k,a,b) écrit avec ∑ dans Word : même présentation que sommetermes
mwsum:=proc() local mwA,mwr,mwq;
  mwA:=tail(args);
  if (size(mwA)!=4) { return ["_texte","sum : utiliser sum(terme, k, debut, fin)"]; }
  mwr:=expr("sum("+string(mwA[0])+","+string(mwA[1])+","+string(mwA[2])+","+string(mwA[3])+")");
  if (type(mwr)==integer or type(mwr)==rational) { return mwr; }
  if (type(mwA[2])!=integer or type(mwA[3])!=integer) { mwq:=mwtelescope(mwA[0],mwA[1],mwA[2],mwA[3]); if (mwq!="non" and mwq!=undef) { return mwecriresomme(mwq); } }
  if (contains(lname(mwr),mwA[1])>0) { return expr("mwsomme("+string(mwA[0])+","+string(mwA[1])+","+string(mwA[2])+","+string(mwA[3])+")"); }
  // Psi, euler_gamma (sum(1/k,k,1,n)=euler_gamma+Psi(n+1)) : somme gardee telle quelle, comme Maxima ; mwsomme (non definie) reste inerte dans les calculs suivants et se relit sum (traduction.js, retourNoms)
  if (contains(string(mwr),"Psi") or contains(string(mwr),"euler_gamma") or contains(string(mwr),"sum(")) { mwq:=simplify(mwr); if (!contains(string(mwq),"Psi") and !contains(string(mwq),"euler_gamma") and !contains(string(mwq),"sum(")) { return mwecriresomme(mwq); } }
  if (contains(string(mwr),"Psi") or contains(string(mwr),"euler_gamma")) { return expr("mwsomme("+string(mwA[0])+","+string(mwA[1])+","+string(mwA[2])+","+string(mwA[3])+")"); }
  return mwecriresomme(mwr);
end
//==== AJOUTS DU 13/10/2026 ====
//---- format (Algebre_lineaire.mac) : [nombre de lignes, nombre de colonnes]
mwformat(mwM):={ mwM:=mwsanstag(mwM);
  if (!mwestmatrice(mwM)) { return ["_texte","format : l'argument doit etre une matrice"]; }
  return [size(mwM),size(mwM[0])];
}
//---- comatrice (Algebre_lineaire.mac) : matrice des cofacteurs, transpose(adjoint(M))
mwcomatrice(mwM):={ local mwn,mwi,mwj,mwC,mwl;
  mwM:=mwsanstag(mwM);
  if (!mwestmatrice(mwM) or size(mwM)!=size(mwM[0])) { return ["_texte","comatrice : la matrice doit etre carree"]; }
  mwn:=size(mwM);
  if (mwn==1) { return [[1]]; }
  mwC:=[];
  for (mwi:=0;mwi<mwn;mwi++) {
    mwl:=[];
    for (mwj:=0;mwj<mwn;mwj++) { mwl:=append(mwl,normal((-1)^(mwi+mwj)*det(delcols(delrows(mwM,mwi),mwj)))); }
    mwC:=append(mwC,mwl);
  }
  return mwC;
}
//---- égalité « à la Maxima » : expressions simplifiées de la même façon (x*x = x^2, mais (2*x+2)/2 # x+1)
mwmonome(mwe):={ local mws; if (type(mwe)!=expression) { return true; }
  mws:=string(mwe); if (mws[0]=="-") { mws:=mid(mws,1); }
  return contains(mws,"+")==0 and contains(mws,"-")==0;
}
//---- (suite) mwmemeexpr
mwmemeexpr(mwa,mwb):={
  if (normal(mwa-mwb)!=0) { return false; }
  if (mwmonome(mwa) and mwmonome(mwb)) { return true; }
  if (type(mwa)!=expression or type(mwb)!=expression) { return false; }
  if (string(mwa)==string(mwb)) { return true; }
  return sommet(mwa)==sommet(mwb) and size(op(mwa))==size(op(mwb));
}
//---- listedespositions (listes.mac) : positions de x dans L, ou 0
mwlistedespositions(mwL,mwx):={ local mwi,mwr;
  if (type(mwL)!=vector) { return ["_texte","listedespositions : le premier argument doit etre une liste"]; }
  mwr:=[];
  for (mwi:=0;mwi<size(mwL);mwi++) { if (mwmemeexpr(mwL[mwi],mwx)) { mwr:=append(mwr,mwi+1); } }
  if (size(mwr)==0) { return 0; }
  return mwr;
}
//---- fraccont (nombres.mac) : cf(float(x)) de Maxima. Le flottant (valeur exacte du nombre en double précision) est
// remplacé par la fraction obtenue en développant jusqu'à l'erreur relative ratepsilon = 2e-15 (comme rat de Maxima),
// puis écrit sous forme normale (dernier quotient >= 2)
mwfraccont(mwx):={ local mwv,mwm,mwe,mwd,mwxx,mwa,mwL,mwp0,mwp1,mwq0,mwq1,mwt,mwk;
  mwv:=evalf(mwx,40);
  if (type(mwv)!=real and type(mwv)!=integer) { return ["_texte","fraccont : l'argument doit etre un nombre reel"]; }
  if (mwv==0) { return [0]; }
  mwm:=abs(mwv); mwe:=floor(evalf(ln(mwm)/ln(2)));
  while (2^mwe>mwm) { mwe:=mwe-1; }
  while (2^(mwe+1)<=mwm) { mwe:=mwe+1; }
  mwd:=sign(mwv)*round(mwm*2^(52-mwe))/2^(52-mwe);
  mwxx:=mwd; mwL:=[]; mwp0:=0; mwp1:=1; mwq0:=1; mwq1:=0;
  for (mwk:=0;mwk<300;mwk++) {
    mwa:=floor(mwxx); mwL:=append(mwL,mwa);
    mwt:=mwa*mwp1+mwp0; mwp0:=mwp1; mwp1:=mwt; mwt:=mwa*mwq1+mwq0; mwq0:=mwq1; mwq1:=mwt;
    if (mwxx==mwa or abs(mwd-mwp1/mwq1)<=2/10^15*abs(mwd)) { break; }
    mwxx:=1/(mwxx-mwa);
  }
  mwk:=size(mwL);
  if (mwk>1 and mwL[mwk-1]==1) { mwL:=append(mid(mwL,0,mwk-2),mwL[mwk-2]+1); }
  return mwL;
}
//---- fractioncontinue (arithmetique.mac) : quotients partiels (rationnel exact, ou réel en grande précision)
mwfcquotients(mwx,mwn):={ local mwy,mwa,mwL,mwk;
  if (type(mwx)==integer or type(mwx)==rational) { mwy:=mwx; } else { mwy:=evalf(mwx,max(40,4*mwn)); }
  mwL:=[];
  for (mwk:=1;mwk<=mwn;mwk++) { mwa:=floor(mwy); mwL:=append(mwL,mwa); if (mwy-mwa==0) { break; } mwy:=1/(mwy-mwa); }
  return mwL;
}
//---- (suite) mwfcvaleur : valeur exacte de [a0, a1, ..., an]
mwfcvaleur(mwL):={ local mwv,mwk; mwv:=mwL[size(mwL)-1];
  for (mwk:=size(mwL)-2;mwk>=0;mwk--) { mwv:=mwL[mwk]+1/mwv; }
  return mwv;
}
//---- (suite) mwfcchaine : "a0+1/(a1+1/(...+1/an))", sans simplification
mwfcchaine(mwL):={ local mwn,mws,mwk;
  mwn:=size(mwL); mws:=string(mwL[mwn-1]);
  for (mwk:=mwn-2;mwk>=0;mwk--) {
    if (mwk==mwn-2 and mwL[mwn-1]>0) { mws:=string(mwL[mwk])+"+1/"+mws; } else { mws:=string(mwL[mwk])+"+1/("+mws+")"; }
  }
  return mws;
}
//---- (suite) mwfractioncontinue : la fraction étagée et sa valeur, affichées sans simplification
mwfractioncontinue:=proc() local mwA,mwL,mwx,mwk;
  mwA:=tail(args);
  if (size(mwA)==1 and type(mwA[0])==vector) { mwL:=mwA[0]; }
  else { if (size(mwA)==1 and (type(mwA[0])==integer or type(mwA[0])==rational)) { mwL:=mwfcquotients(mwA[0],10000); }
  else { if (size(mwA)==2 and type(mwA[1])==integer and mwA[1]>=1 and (type(evalf(mwA[0]))==real or type(evalf(mwA[0]))==integer)) { mwL:=mwfcquotients(mwA[0],mwA[1]); }
  else { return ["_texte","donner une liste, un rationnel, ou un reel et un nombre de termes"]; } } }
  if (size(mwL)==0) { return ["_texte","les quotients partiels doivent etre des entiers"]; }
  for mwx in mwL do if (type(mwx)!=integer) { return ["_texte","les quotients partiels doivent etre des entiers"]; } od;
  return ["_brut",mwfcchaine(mwL)+"="+string(mwfcvaleur(mwL))];
end
//---- oplignessysteme (systèmes.mac) : opérations sur les équations d'un système, appliquées aux deux membres
mwolsmembres(mwe):={ if (type(mwe)==expression and sommet(mwe)=='=') { return [left(mwe),right(mwe)]; } return [mwe,0]; }
//---- (suite) mwoplignessysteme
mwoplignessysteme(mwS,mwlig,mwcomb):={ local mwE,mwn,mwC,mwK,mwv,mwN,mwk,mwvs,mwg,mwd,mwreste,mwa,mwi;
  if (type(mwS)!=vector or size(mwS)==0) { return ["_texte","oplignessysteme : le premier argument doit etre une liste d'equations"]; }
  mwE:=map(mwS,mwolsmembres); mwn:=size(mwE);
  if (type(mwlig)==vector) { mwC:=mwlig; } else { mwC:=[mwlig]; }
  if (type(mwcomb)==vector) { mwK:=mwcomb; } else { mwK:=[mwcomb]; }
  if (size(mwC)!=size(mwK)) { return ["_texte","oplignessysteme : il faut autant de lignes que de combinaisons"]; }
  for mwv in mwC do if (mwnumligne(mwv)==0 or mwnumligne(mwv)>mwn) { return ["_texte","oplignessysteme : "+string(mwv)+" n'est pas une ligne du systeme"]; } od;
  if (size(set[op(map(mwC,string))])!=size(mwC)) { return ["_texte","oplignessysteme : une meme ligne est modifiee deux fois"]; }
  mwN:=[];
  for (mwk:=0;mwk<size(mwK);mwk++) {
    mwvs:=[]; for mwv in lname(mwK[mwk]) do if (mwnumligne(mwv)>0) { mwvs:=append(mwvs,mwv); } od;
    if (size(mwvs)==0) { return ["_texte","oplignessysteme : la combinaison doit contenir des lignes L1, L2..."]; }
    mwg:=0; mwd:=0; mwreste:=mwK[mwk];
    for mwv in mwvs do
      mwi:=mwnumligne(mwv);
      if (mwi>mwn) { return ["_texte","oplignessysteme : le systeme n'a pas de ligne "+string(mwv)]; }
      mwa:=normal(diff(mwK[mwk],mwv)); mwreste:=mwreste-mwa*mwv;
      mwg:=mwg+mwa*mwE[mwi-1][0]; mwd:=mwd+mwa*mwE[mwi-1][1];
    od;
    if (normal(mwreste)!=0) { return ["_texte","oplignessysteme : la combinaison doit etre une combinaison lineaire des lignes"]; }
    mwN:=append(mwN,[expand(mwg),expand(mwd)]);
  }
  for (mwk:=0;mwk<size(mwC);mwk++) { mwE[mwnumligne(mwC[mwk])-1]:=mwN[mwk]; }
  return map(mwE,mwm->mwm[0]=mwm[1]);
}
//---- permutlignesysteme (systèmes.mac) : échange de deux équations
mwpermutlignesysteme(mwS,mwl1,mwl2):={ local mwi,mwj,mwt;
  if (type(mwS)!=vector or size(mwS)==0) { return ["_texte","permutlignesysteme : le premier argument doit etre une liste d'equations"]; }
  mwi:=mwnumligne(mwl1); mwj:=mwnumligne(mwl2);
  if (mwi==0 or mwi>size(mwS)) { return ["_texte","permutlignesysteme : "+string(mwl1)+" n'est pas une ligne du systeme"]; }
  if (mwj==0 or mwj>size(mwS)) { return ["_texte","permutlignesysteme : "+string(mwl2)+" n'est pas une ligne du systeme"]; }
  mwt:=mwS[mwi-1]; mwS[mwi-1]:=mwS[mwj-1]; mwS[mwj-1]:=mwt;
  return mwS;
}
//---- sommerecurrente (suites.mac) : somme des termes, terme final entier (suiterec) ou littéral/inf (forme explicite)
mwsommerecurrente:=proc() local mwA,mwR,mwu,mwn,mwN,mwC,mwT,mwdebut,mwr,mwt,mws,mwi;
  mwA:=tail(args);
  if (size(mwA)<4 or size(mwA)>5) { return ["_texte","sommerecurrente : utiliser sommerecurrente(relation, u, n, terme final, [premiers termes])"]; }
  mwR:=mwA[0]; mwu:=mwA[1]; mwn:=mwA[2]; mwN:=mwA[3]; mwC:=[];
  if (size(mwA)==5) { mwC:=mwA[4]; if (type(mwC)!=vector) { mwC:=[mwC]; } }
  if (type(mwu)!=identifier or type(mwn)!=identifier) { return ["_texte","sommerecurrente : le 2e argument est le nom de la suite, le 3e celui de l'indice"]; }
  mwT:=mwpremiers(mwu,mwC);
  if (size(mwT)==0) { mwdebut:=1; } else { mwdebut:=min(map(mwT,mwt->mwt[0])); }
  if (type(mwN)==integer) {
    if (mwN<mwdebut) { return ["_texte","sommerecurrente : le terme final est avant le premier terme"]; }
    mwr:=mwsuiterec(mwR,mwu,mwn,mwN,mwC,tous);
    if (type(mwr)!=vector or size(mwr)==0 or mwr[0]!="_matrice") { return mwr; }
    mws:=0; for (mwi:=1;mwi<size(mwr);mwi++) { mws:=mws+mwr[mwi][1]; }
    return expand(mws);
  }
  mwr:=mwrecurrentversexplicite(mwR,mwu,mwn,mwC);
  if (type(mwr)==vector) { return ["_texte","sommerecurrente : pas de forme explicite, donc pas de formule pour la somme (donner un terme final entier)"]; }
  mwt:=subst(right(mwr),mwn=mwkrec);
  mwr:=mwsommetermes(mwt,mwkrec,mwdebut,mwN);
  if (type(mwr)==vector) { return mwr; }
  if (contains(lname(mwr),mwkrec)>0) { return ["_texte","sommerecurrente : pas de formule trouvee pour la somme"]; }
  return mwr;
end
//---- bissectrice (geometrie.mac) : vecteur nul ?
mwbisnul(mww):={ local mwc; for mwc in mww do if (normal(mwc[0])!=0) { return false; } od; return true; }
//---- (suite) mwbisneg : nombre dont on peut décider qu'il est négatif
mwbisneg(mwc):={ local mwv; mwv:=evalf(mwc); if (type(mwv)==real or type(mwv)==integer or type(mwv)==rational) { return mwv<0; } return false; }
//---- (suite) mwbisdirection : ||v||*u + ||u||*v, simplifié
mwbisdirection(mwu,mwv):={ local mww;
  mww:=mwnorme(mwv)*mwu+mwnorme(mwu)*mwv;
  mww:=map(mww,mwl->[simplify(mwl[0])]);
  return mwsimplifiervecteur(mww);
}
//---- (suite) mwbisdroite : droite passant par P dirigée par la bissectrice (angle plat : perpendiculaire)
mwbisdroite(mwP,mwu,mwv):={ local mww;
  mww:=mwbisdirection(mwu,mwv);
  if (mwbisnul(mww)) {
    if (size(mwP)==2) { return mwsimplifiereq(mwprodscal(mwu,[[x-mwP[0]],[y-mwP[1]]])=0); }
    return mwplan(mwP,mwu);
  }
  return mwdroite(mwP,mww);
}
//---- (suite) mwbisnormer : premier coefficient (x, puis y, puis z) positif
mwbisnormer(mwr):={ local mwe,mwk,mwc;
  if (type(mwr)==vector) { return map(mwr,mwbisnormer); }
  mwe:=expand(left(mwr)-right(mwr));
  for mwk in [x,y,z] do
    mwc:=normal(coeff(mwe,mwk,1));
    if (mwc!=0) { if (mwbisneg(mwc)) { mwe:=-mwe; } break; }
  od;
  return expand(mwe)=0;
}
//---- (suite) mwbisesteq / mwbisestdroite
mwbisesteq(mwe):={ return type(mwe)==expression and sommet(mwe)=='='; }
//---- (suite) mwbisestdroite
mwbisestdroite(mwd):={ if (mwbisesteq(mwd)) { return true; } return type(mwd)==vector and size(mwd)==2 and mwbisesteq(mwd[0]) and mwbisesteq(mwd[1]); }
//---- (suite) mwbisestpoint : liste de coordonnées (sans équation)
mwbisestpoint(mwp):={ local mwc; if (type(mwp)!=vector or mwestmat(mwp)) { return false; } for mwc in mwp do if (mwbisesteq(mwc)) { return false; } od; return true; }
//---- (suite) mwbissectrice : aiguillage
mwbissectrice:=proc() local mwA,mwn,mwA1,mwB,mwC1,mwu,mwv,mwd1,mwd2,mwI,mwM,mww,mwuu,mwuv,mwvv,mwuw,mwvw,mwdet,mwal,mwbe,mwdim;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn==3 and mwbisestpoint(mwA[0]) and mwbisestpoint(mwA[1]) and mwbisestpoint(mwA[2])) {
    mwA1:=mwA[0]; mwB:=mwA[1]; mwC1:=mwA[2];
    if (size(mwA1)!=size(mwB) or size(mwA1)!=size(mwC1) or (size(mwA1)!=2 and size(mwA1)!=3)) { return ["_texte","bissectrice : les trois points doivent avoir 2 ou 3 coordonnees"]; }
    mwu:=mwvecteur(mwB,mwA1); mwv:=mwvecteur(mwB,mwC1);
    if (mwbisnul(mwu) or mwbisnul(mwv)) { return ["_texte","bissectrice : le sommet B doit etre distinct de A et de C"]; }
    return mwbisnormer(mwbisdroite(mwB,mwu,mwv));
  }
  if (mwn==3 and mwbisestpoint(mwA[0]) and mwestmat(mwA[1]) and mwestmat(mwA[2])) {
    mwB:=mwA[0]; mwu:=mwA[1]; mwv:=mwA[2];
    if (size(mwu)!=size(mwB) or size(mwv)!=size(mwB)) { return ["_texte","bissectrice : le point et les vecteurs doivent avoir la meme dimension"]; }
    if (mwbisnul(mwu) or mwbisnul(mwv)) { return ["_texte","bissectrice : les vecteurs ne doivent pas etre nuls"]; }
    return mwbisnormer(mwbisdroite(mwB,mwu,mwv));
  }
  if ((mwn==2 or (mwn==3 and mwbisestpoint(mwA[2]))) and mwbisestdroite(mwA[0]) and mwbisestdroite(mwA[1])) {
    mwd1:=mwA[0]; mwd2:=mwA[1];
    if ((type(mwd1)==vector and type(mwd2)!=vector) or (type(mwd1)!=vector and type(mwd2)==vector)) { return ["_texte","bissectrice : les deux droites doivent etre toutes les deux du plan ou toutes les deux de l'espace"]; }
    if (type(mwd1)==vector) { mwdim:=3; } else { mwdim:=2; }
    mwu:=mwvecteurdirecteur(mwd1); mwv:=mwvecteurdirecteur(mwd2);
    mwI:=mwtestconcourance(mwd1,mwd2);
    if (type(mwI)!=vector or size(mwI)==0 or type(mwI[0])==string) { return ["_texte","bissectrice : les deux droites ne sont pas secantes"]; }
    if (mwn==3) {
      mwM:=mwA[2];
      if (size(mwM)!=mwdim) { return ["_texte","bissectrice : le point M n'a pas la bonne dimension"]; }
      mww:=mwvecteur(mwI,mwM);
      mwuu:=mwprodscal(mwu,mwu); mwuv:=mwprodscal(mwu,mwv); mwvv:=mwprodscal(mwv,mwv);
      mwuw:=mwprodscal(mwu,mww); mwvw:=mwprodscal(mwv,mww);
      mwdet:=normal(mwuu*mwvv-mwuv^2);
      mwal:=normal((mwuw*mwvv-mwuv*mwvw)/mwdet); mwbe:=normal((mwuu*mwvw-mwuv*mwuw)/mwdet);
      if (!mwbisnul(mww-mwal*mwu-mwbe*mwv)) { return ["_texte","bissectrice : le point M n'est pas dans le plan des deux droites"]; }
      if (mwal==0 or mwbe==0) { return ["_texte","bissectrice : le point M est sur l'une des droites"]; }
      if (mwbisneg(mwal)) { mwu:=-mwu; }
      if (mwbisneg(mwbe)) { mwv:=-mwv; }
      return mwbisnormer(mwbisdroite(mwI,mwu,mwv));
    }
    if (mwbisneg(normal(mwprodscal(mwu,mwv)))) { mwv:=-mwv; }
    return mwbisnormer([mwbisdroite(mwI,mwu,mwv),mwbisdroite(mwI,mwu,-mwv)]);
  }
  return ["_texte","bissectrice : utiliser bissectrice(A, B, C), bissectrice(B, u, v), bissectrice(d1, d2) ou bissectrice(d1, d2, M)"];
end
//---- planbissecteur (geometrie.mac) : premier membre f = 0 d'un plan, ou 0 si ce n'est pas un plan
mwpbmembre(mwP):={ local mwf;
  if (!mwbisesteq(mwP)) { return 0; }
  mwf:=expand(left(mwP)-right(mwP));
  if (degree(mwf,x)>1 or degree(mwf,y)>1 or degree(mwf,z)>1) { return 0; }
  if (coeff(coeff(mwf,x,1),y,1)!=0 or coeff(coeff(mwf,x,1),z,1)!=0 or coeff(coeff(mwf,y,1),z,1)!=0) { return 0; }
  if (coeff(mwf,x,1)==0 and coeff(mwf,y,1)==0 and coeff(mwf,z,1)==0) { return 0; }
  return mwf;
}
//---- (suite) mwpbsigne : -1 si négatif, sinon 1
mwpbsigne(mwc):={ if (mwbisneg(mwc)) { return -1; } return 1; }
//---- (suite) mwplanbissecteur
mwplanbissecteur:=proc() local mwA,mwn,mwf1,mwf2,mwn1,mwn2,mwa1,mwa2,mwM,mwc1,mwc2,mwsg,mwk;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn<2 or mwn>3) { return ["_texte","planbissecteur : utiliser planbissecteur(plan1, plan2) ou planbissecteur(plan1, plan2, point)"]; }
  mwf1:=mwpbmembre(mwA[0]); mwf2:=mwpbmembre(mwA[1]);
  if (mwf1==0 or mwf2==0) { return ["_texte","planbissecteur : les deux premiers arguments doivent etre des equations de plans"]; }
  mwn1:=[[coeff(mwf1,x,1)],[coeff(mwf1,y,1)],[coeff(mwf1,z,1)]];
  mwn2:=[[coeff(mwf2,x,1)],[coeff(mwf2,y,1)],[coeff(mwf2,z,1)]];
  if (mwbisnul(mwprodvect(mwn1,mwn2))) {
    for mwk in [x,y,z] do if (coeff(mwf1,mwk,1)!=0) { if (normal(mwf1*coeff(mwf2,mwk,1)-mwf2*coeff(mwf1,mwk,1))==0) { return ["_texte","planbissecteur : les deux plans sont confondus"]; } break; } od;
    return ["_texte","planbissecteur : les deux plans sont paralleles"];
  }
  mwa1:=simplify(mwnorme(mwn1)); mwa2:=simplify(mwnorme(mwn2));
  if (mwn==3) {
    mwM:=mwA[2];
    if (type(mwM)!=vector or size(mwM)!=3) { return ["_texte","planbissecteur : le point doit avoir 3 coordonnees"]; }
    mwc1:=normal(subst(mwf1,[x,y,z],mwM)); mwc2:=normal(subst(mwf2,[x,y,z],mwM));
    if (mwc1==0 or mwc2==0) { return ["_texte","planbissecteur : le point est sur l'un des deux plans"]; }
    return mwbisnormer(mwsimplifiereq(mwpbsigne(mwc1)*mwa2*mwf1-mwpbsigne(mwc2)*mwa1*mwf2=0));
  }
  mwsg:=mwpbsigne(-normal(mwprodscal(mwn1,mwn2)));
  return mwbisnormer([mwsimplifiereq(mwa2*mwf1-mwsg*mwa1*mwf2=0),mwsimplifiereq(mwa2*mwf1+mwsg*mwa1*mwf2=0)]);
end
//==== CALCUL INTÉGRAL (analyse.mac) : ipp, changementdevariable ====
// Résultats étiquetés : traduction.js écrit la formule (intégrales et crochet non calculés)
//---- l'expression contient-elle une intégrale non calculée ?
mwnoncalculee(mwe):={ return inString(string(mwe),"integrate")>=0 or inString(string(mwe),"int(")>=0; }
//==== POLYNÔMES (polynomes.mac) dans un programme : hors programme, traduction.js calcule ces macros lui-même (exposants
// littéraux, écriture ordonnée) ; ici, versions Giac (exposants entiers), résultats réutilisables dans la suite du programme
//---- variable : 2e argument si c'est un nom, sinon x
mwplvar(mwA):={ if (size(mwA)>=2 and type(mwA[1])==identifier) { return mwA[1]; } return x; }
//---- coordonnées [c_0,...,c_n] : liste, matrice colonne ou ligne, ou matrice étiquetée ["_matrice",...] (sousespacepropre)
mwplcoords(mwv):={ if (type(mwv)==vector and size(mwv)>0 and mwv[0]=="_matrice") { mwv:=tail(mwv); } return flatten(mwv); }
//---- polynomecoordonnees (polynomes.mac, dans un programme)
mwpolynomecoordonnees:=proc() local mwA,mwv,mwx,mwk,mwr;
  mwA:=tail(args);
  if (size(mwA)<1 or size(mwA)>2) { error("polynomecoordonnees([c_0,...,c_n], x) : polynome de coordonnees c_0,...,c_n dans la base canonique"); }
  mwv:=mwplcoords(mwA[0]); mwx:=mwplvar(mwA); mwr:=0;
  for mwk from 0 to size(mwv)-1 do mwr:=mwr+mwv[mwk]*mwx^mwk; od;
  return mwr;
end
//---- coordonnees (polynomes.mac, dans un programme)
mwcoordonnees:=proc() local mwA,mwP,mwx,mwn,mwd,mwk,mwr;
  mwA:=tail(args);
  if (size(mwA)<1 or size(mwA)>3) { error("coordonnees(P, x, n) : coordonnees de P dans la base canonique de R_n[x]"); }
  mwx:=mwplvar(mwA); mwP:=expand(mwA[0]); mwd:=degree(mwP,mwx);
  if (size(mwA)==3) { mwn:=mwA[2]; if (mwd>mwn) { error("coordonnees : le polynome n est pas dans R_"+string(mwn)+"[x]"); } } else { mwn:=max(mwd,0); }
  mwr:=[]; for mwk from 0 to mwn do mwr:=append(mwr,coeff(mwP,mwx,mwk)); od;
  return mwr;
end
//---- ordonner (polynomes.mac, dans un programme)
mwordonner:=proc() local mwA; mwA:=tail(args); return expand(mwA[0]); end
//---- degre (polynomes.mac, dans un programme)
mwdegre:=proc() local mwA,mwP; mwA:=tail(args); mwP:=expand(mwA[0]); if (mwP==0) { return -infinity; } return degree(mwP,mwplvar(mwA)); end
//---- valuation (polynomes.mac, dans un programme)
mwvaluation:=proc() local mwA,mwP; mwA:=tail(args); mwP:=expand(mwA[0]); if (mwP==0) { return +infinity; } return valuation(mwP,mwplvar(mwA)); end
//---- coefficient (polynomes.mac, dans un programme)
mwcoefficient:=proc() local mwA; mwA:=tail(args);
  if (size(mwA)!=3) { error("coefficient(P, x, n) : coefficient de x^n dans P"); }
  return coeff(expand(mwA[0]),mwA[1],mwA[2]);
end
//---- fonctions formelles (f(x), P(x) non définies, écrites mwffP par traduction.js) : primitive fournie par traduction.js
mwestprimconnue(mwe):={ return type(mwe)==vector and size(mwe)==3 and mwe[0]=="mwprimconnue"; }
//---- subst(e, x=a) avec des dérivées de fonctions formelles : diff(P(x),x,k) devient mwder(P,k,x) (subst de diff(P(x),x) échoue),
// relu P'(a) par traduction.js
mwsubstf(mwe,mwx,mwa):={ local mwL,mwv,mwo,mwP,mwQ,mwk;
  mwL:=lvar(mwe); mwP:=[]; mwQ:=[];
  for mwv in mwL do
    if (type(mwv)==expression and string(sommet(mwv))=="'diff'") { mwo:=[op(mwv)]; mwk:=1; if (size(mwo)>=3) { mwk:=mwo[2]; }
      mwP:=append(mwP,mwv); mwQ:=append(mwQ,mwder(op(mwo[0])[0],mwk,mwx)); }
  od;
  if (size(mwP)>0) { mwe:=subst(mwe,mwP,mwQ); }
  return subst(mwe,mwx=mwa);
}
//---- ipp (analyse.mac) : ipp(u', v [, x] [, a, b])
mwipp:=proc() local mwA,mwn,mwup,mwv,mwx,mwu,mwdv,mwL,mwa,mwb,mwub,mwvb,mwua,mwva;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn<2 or mwn>5) { error("ipp : utiliser ipp(u'(x), v(x)) ou ipp(u'(x), v(x), a, b)"); }
  mwup:=mwA[0]; mwv:=mwA[1];
  if (mwn==3 or mwn==5) { mwx:=mwA[2]; }
  else {
    mwL:=lname([mwup,mwv]);
    if (member(x,mwL)>0 or size(mwL)==0) { mwx:=x; }
    else { if (size(mwL)==1) { mwx:=mwL[0]; } else { error("ipp : préciser la variable, par exemple ipp(u', v, t) ou ipp(u', v, t, a, b)"); } }
  }
  // primitive formelle calculée par traduction.js (fonctions non définies : P'(x), P''(x)…) : mwprimconnue(u, u')
  if (mwestprimconnue(mwup)) { mwu:=mwup[1]; mwup:=mwup[2]; }
  else {
  // primitive par rapport à une variable provisoire (integrate ne lit pas la valeur d'une variable locale)
  mwu:=subst(integrate(subst(mwup,mwx=mwvarint),mwvarint),mwvarint=mwx);
  if (mwnoncalculee(mwu)) { error("ipp : pas de primitive trouvée pour u' = "+string(mwup)); }
  mwu:=ratnormal(mwu);
  }
  mwdv:=ratnormal(subst(diff(subst(mwv,mwx=mwvarint),mwvarint),mwvarint=mwx));
  if (mwn>=4) { mwa:=mwA[mwn-2]; mwb:=mwA[mwn-1];
    mwub:=simplify(mwsubstf(mwu,mwx,mwb)); mwvb:=simplify(mwsubstf(mwv,mwx,mwb)); mwua:=simplify(mwsubstf(mwu,mwx,mwa)); mwva:=simplify(mwsubstf(mwv,mwx,mwa));
    return ["_ipp",mwup,mwv,mwu,mwdv,mwx,mwa,mwb,mwub,mwvb,mwua,mwva,simplify(mwub*mwvb-mwua*mwva)]; }
  return ["_ipp",mwup,mwv,mwu,mwdv,mwx];
end
//---- facteurs d'un produit
mwcdvfacteurs(mwe):={ if (type(mwe)==expression and string(sommet(mwe))=="'*'") { return [op(mwe)]; } return [mwe]; }
//---- f contient-elle déjà phi'(t) en facteur ? (l'étape g(phi(t))·phi'(t) est alors inutile)
mwcdvcontient(mwf,mwd):={ local mwL,mwx,mwk;
  mwL:=mwcdvfacteurs(mwf);
  for mwx in mwcdvfacteurs(mwd) do
    if (mwx!=1) { mwk:=member(mwx,mwL); if (mwk==0) { return false; } mwL:=suppress(mwL,mwk-1); }
  od;
  return true;
}
//---- dérivée par rapport à une variable donnée par son nom (diff ne lit pas la valeur d'une variable locale)
mwcdvderivee(mwe,mwv):={ return ratnormal(subst(diff(subst(mwe,mwv=mwvarint),mwvarint),mwvarint=mwv)); }
//---- g(u) tel que g(phi(t))·phi'(t) = h(t) ; [] si impossible
mwcdvenu(mwh,mwt,mwu,mwphi,mwrad):={ local mwq,mwS,mws,mwg,mwr;
  mwq:=mwcdvderivee(mwphi,mwt);
  if (normal(mwq)==0) { return []; }
  mwq:=simplify(mwh/mwq);
  mwS:=solve(mwu=mwphi,mwt); mwr:=[];
  for mws in mwS do
    if (size(mwr)==0) {
      mwg:=simplify(subst(mwq,mwt=mws));
      // u = racine(...) est positif : |u| = u
      if (mwrad) { mwg:=simplify(subst(mwg,abs(mwu)=mwu)); }
      if (member(mwt,lname(mwg))==0 and inString(string(mwg),"abs")<0 and inString(string(subst(mwg,mwu=mwphi)),"abs")<0) {
        if (normal(simplify(subst(mwg,mwu=mwphi)-mwq))==0 or mwproche(subst(mwg,mwu=mwphi)-mwq)==1) { mwr:=[mwg]; }
      }
    }
  od;
  return mwr;
}
//---- solution u de psi(u) = c : réelle, positive de préférence
mwcdvborne(mwpsi,mwu,mwc):={ local mwS,mwR,mws;
  mwS:=solve(mwpsi=mwc,mwu);
  if (size(mwS)==0) { error("changementdevariable : impossible de calculer les nouvelles bornes"); }
  mwR:=select(mws->normal(im(mws))==0,mwS);
  if (size(mwR)==0) { return mwS[0]; }
  for mws in mwR do if (evalf(mws)>=0) { return mws; } od;
  return mwR[0];
}
//---- changementdevariable (analyse.mac) : changementdevariable(f, t, u [, a, b], u=phi(t) ou t=psi(u))
mwchangementdevariable:=proc() local mwA,mwn,mwf,mwt,mwu,mweq,mwB,mwNB,mwphi,mwd,mwg,mwrad,mwR,mwI;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn!=4 and mwn!=6) { error("changementdevariable(f, t, u, a, b, u=phi(t)) ou changementdevariable(f, t, u, u=phi(t))"); }
  mwf:=mwA[0]; mwt:=mwA[1]; mwu:=mwA[2]; mweq:=mwA[mwn-1];
  if (mwn==6) { mwB:=[mwA[3],mwA[4]]; } else { mwB:=[]; }
  if (mwt==mwu) { error("changementdevariable : t et u sont deux variables différentes"); }
  if (!mwesteq(mweq)) { error("changementdevariable : le changement de variable s'écrit u=phi(t) ou t=psi(u)"); }
  if (member(mwt,lname(mwf))>0 and member(mwu,lname(mwf))>0) { error("changementdevariable : f doit s'exprimer avec une seule des deux variables"); }
  // ---- u = phi(t)
  if (left(mweq)==mwu and member(mwu,lname(right(mweq)))==0) {
    mwphi:=right(mweq); mwd:=mwcdvderivee(mwphi,mwt);
    if (size(mwB)==2) { mwNB:=[normal(subst(mwphi,mwt=mwB[0])),normal(subst(mwphi,mwt=mwB[1]))]; } else { mwNB:=[]; }
    if (member(mwt,lname(mwf))==0) {
      return ["_cdv",concat([[subst(mwf,mwu=mwphi),mwd],mwt],mwB),concat([[mwf],mwu],mwNB)];
    }
    // f est l'intégrande en t : g(u) avec f(t) = g(phi(t))·phi'(t) ; u = racine(...) est positif
    mwrad:=inString(string(mwphi),"sqrt")>=0 or inString(string(mwphi),"^(1/")>=0;
    mwR:=mwcdvenu(mwf,mwt,mwu,mwphi,mwrad);
    if (size(mwR)==0) { error("changementdevariable : impossible d'écrire "+string(mwf)+" sous la forme g("+string(mwphi)+")*("+string(mwd)+")"); }
    mwg:=mwR[0];
    mwI:=["_cdv",concat([[mwf],mwt],mwB)];
    if (!mwcdvcontient(mwf,mwd)) { mwI:=append(mwI,concat([[subst(mwg,mwu=mwphi),mwd],mwt],mwB)); }
    return append(mwI,concat([[mwg],mwu],mwNB));
  }
  // ---- t = psi(u)
  if (left(mweq)==mwt and member(mwt,lname(right(mweq)))==0) {
    if (member(mwu,lname(mwf))>0) { error("changementdevariable : avec t=psi(u), f est l'intégrande exprimée en t"); }
    mwphi:=right(mweq); mwd:=mwcdvderivee(mwphi,mwu);
    if (size(mwB)==2) { mwNB:=[mwcdvborne(mwphi,mwu,mwB[0]),mwcdvborne(mwphi,mwu,mwB[1])]; } else { mwNB:=[]; }
    return ["_cdv",concat([[mwf],mwt],mwB),concat([[subst(mwf,mwt=mwphi),mwd],mwu],mwNB)];
  }
  error("changementdevariable : le changement de variable s'écrit u=phi(t) ou t=psi(u)");
end
//==== NOMBRES COMPLEXES (alias.mac, complexes.mac) ====
//---- argument (carg) : argument principal ; avec des lettres, atan(b/a) comme l'affiche WordMat
mwargument(mwz):={ local mwr,mwi;
  mwr:=normal(re(mwz)); mwi:=normal(im(mwz));
  if (size(lname([mwr,mwi]))>0) { if (mwr==0) { return sign(mwi)*pi/2; } return normal(atan(mwi/mwr)); }
  return normal(arg(mwz));
}
//---- formealgebrique (rectform) : a + i b
mwformealgebrique(mwz):={ return normal(re(mwz))+i*normal(im(mwz)); }
//---- formeexponentielle (polarform) : r e^(i theta), écrit par traduction.js (Giac calculerait l'exponentielle)
mwformeexponentielle(mwz):={ return ["_expo",simplify(abs(mwz)),mwargument(mwz)]; }
//---- formetrigonometrique (complexes.mac) : r (cos theta + i sin theta), écrit par traduction.js
mwformetrigonometrique(mwz):={
  if (type(mwz)==vector and size(mwz)==2) { mwz:=mwz[0]+i*mwz[1]; }
  if (normal(mwz)==0) { return ["_texte","0 n'a pas de forme trigonométrique : son argument n'est pas défini"]; }
  return ["_trigo",simplify(abs(mwz)),mwargument(mwz)];
}
//---- une racine carrée de w en forme algébrique : x + i y avec x^2 - y^2 = a, 2xy = b
mwracinealg(mww):={ local mwa,mwb,mwm,mwx,mwy;
  mwa:=normal(re(mww)); mwb:=normal(im(mww));
  if (mwb==0) { if (evalf(mwa)<0) { return i*simplify(sqrt(-mwa)); } return simplify(sqrt(mwa)); }
  mwm:=simplify(abs(mww));
  mwx:=simplify(sqrt((mwm+mwa)/2)); mwy:=simplify(sqrt((mwm-mwa)/2));
  if (evalf(mwb)<0) { mwy:=-mwy; }
  return mwx+i*mwy;
}
//---- equationseconddegre (complexes.mac) : [Delta, delta, z_1, z_2] ou [Delta = 0, z_0]
mwequationseconddegre:=proc() local mwA,mwn,mwe,mwv,mwL,mwa,mwb,mwc,mwD,mwd,mwz1,mwz2;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn==3) { mwa:=mwA[0]; mwb:=mwA[1]; mwc:=mwA[2]; mwv:=z; }
  else {
    if (mwn<1 or mwn>2) { error("equationseconddegre(a*z^2+b*z+c=0) ou equationseconddegre(a, b, c)"); }
    mwe:=mwexpr(mwA[0]);
    if (mwn==2) { mwv:=mwA[1]; }
    else { mwL:=lname(mwe); if (member(z,mwL)>0) { mwv:=z; } else { if (size(mwL)==1) { mwv:=mwL[0]; } else { error("equationseconddegre : préciser la variable, par exemple equationseconddegre(E, z)"); } } }
    mwe:=expand(subst(mwe,mwv=mwvarint));
    if (degree(mwe,mwvarint)!=2) { error("equationseconddegre : l'équation n'est pas du second degré"); }
    mwa:=coeff(mwe,mwvarint,2); mwb:=coeff(mwe,mwvarint,1); mwc:=coeff(mwe,mwvarint,0);
  }
  if (normal(mwa)==0) { error("equationseconddegre : le coefficient de z^2 est nul"); }
  mwD:=mwformealgebrique(mwb^2-4*mwa*mwc);
  if (normal(mwD)==0) { return ["_eq2",string(mwv),0,mwformealgebrique(-mwb/(2*mwa))]; }
  mwd:=mwracinealg(mwD);
  mwz1:=mwformealgebrique((-mwb-mwd)/(2*mwa)); mwz2:=mwformealgebrique((-mwb+mwd)/(2*mwa));
  return ["_eq2",string(mwv),mwD,mwd,mwz1,mwz2];
end
//---- affixe d'un point [x,y], d'un vecteur colonne [[a],[b]] ou d'un complexe (cx_z de complexes.mac)
mwcxz(mwp):={
  if (type(mwp)==vector and size(mwp)==2) {
    if (type(mwp[0])==vector) { if (size(mwp[0])==1 and type(mwp[1])==vector and size(mwp[1])==1) { return mwp[0][0]+i*mwp[1][0]; } return mwp; }
    return mwp[0]+i*mwp[1];
  }
  if (type(mwp)==vector and size(mwp)==1 and type(mwp[0])!=vector) { return mwp[0]; }
  return mwp;
}
//---- nul (cx_nul)
mwcxnul(mwe):={ return normal(mwformealgebrique(mwe))==0; }
//---- réel (cx_reel)
mwcxreel(mwe):={ return normal(im(mwe))==0; }
//---- affixe (complexes.mac) : affixe(point), affixe(vecteur), affixe(A, B) = zB - zA, liste de points
mwaffixe:=proc() local mwA,mwp;
  mwA:=tail(args);
  if (size(mwA)==2) { return mwformealgebrique(mwcxz(mwA[1])-mwcxz(mwA[0])); }
  if (size(mwA)!=1) { return ["_texte","affixe(point), affixe(vecteur) ou affixe(A, B)"]; }
  mwp:=mwA[0];
  if (type(mwp)==vector and size(mwp)>0 and type(mwp[0])==vector and not(size(mwp)==2 and size(mwp[0])==1)) { return map(mwp,mwq->mwformealgebrique(mwcxz(mwq))); }
  if (type(mwp)==vector and size(mwp)!=2) { return ["_texte","affixe : un point [x, y] ou un vecteur du plan (matrice colonne a deux lignes)"]; }
  return mwformealgebrique(mwcxz(mwp));
end
//---- affixeverspoint (complexes.mac) : [partie réelle, partie imaginaire]
mwaffixeverspoint(mwe):={
  if (type(mwe)==vector) { return map(mwe,mwaffixeverspoint); }
  return [simplify(normal(re(mwe))),simplify(normal(im(mwe)))];
}
//---- alignes (complexes.mac) : (zC - zA)/(zB - zA) réel
mwalignes(mwA,mwB,mwC):={ local mwa,mwb,mwc;
  mwa:=mwcxz(mwA); mwb:=mwcxz(mwB); mwc:=mwcxz(mwC);
  if (mwcxnul(mwb-mwa) or mwcxnul(mwc-mwa)) { return ["_symbole","vrai"]; }
  if (mwcxreel((mwc-mwa)/(mwb-mwa))) { return ["_symbole","vrai"]; }
  return ["_symbole","faux"];
}
//---- cocycliques (complexes.mac) : birapport réel, points non alignés
mwcocycliques(mwA,mwB,mwC,mwD):={ local mwa,mwb,mwc,mwd;
  mwa:=mwcxz(mwA); mwb:=mwcxz(mwB); mwc:=mwcxz(mwC); mwd:=mwcxz(mwD);
  if (mwcxnul(mwa-mwb) or mwcxnul(mwa-mwc) or mwcxnul(mwa-mwd) or mwcxnul(mwb-mwc) or mwcxnul(mwb-mwd) or mwcxnul(mwc-mwd)) {
    return ["_texte","cocycliques : les quatre points doivent etre distincts"]; }
  if (mwalignes(mwa,mwb,mwc)[1]=="vrai" and mwalignes(mwa,mwb,mwd)[1]=="vrai") { return ["_symbole","faux"]; }
  if (mwcxreel(((mwc-mwa)/(mwc-mwb))/((mwd-mwa)/(mwd-mwb)))) { return ["_symbole","vrai"]; }
  return ["_symbole","faux"];
}
//---- testcocyclicite (geometrie.mac) : trois points ou plus, plan ou espace ; équation du cercle, ou phrase
mwtestcocyclicite:=proc() local mwA,mwn,mwd,mwi,mwj,mwl,mwC,mwT,mwu,mwR,mwP,mwp,mwr;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn<3) { return ["_symbole","erreur"]; }
  if (type(mwA[0])!=vector) { return ["_symbole","erreur"]; }
  mwd:=size(mwA[0]);
  if (mwd!=2 and mwd!=3) { return ["_symbole","erreur"]; }
  for mwp in mwA do if (not(mwestpoint(mwp)) or size(mwp)!=mwd) { return ["_symbole","erreur"]; } od;
  // premier triplet de points non alignés
  mwT:=[];
  for (mwi:=0;mwi<mwn-2 and size(mwT)==0;mwi++) {
    for (mwj:=mwi+1;mwj<mwn-1 and size(mwT)==0;mwj++) {
      for (mwl:=mwj+1;mwl<mwn and size(mwT)==0;mwl++) {
        if (rank(normal([mwA[mwj]-mwA[mwi],mwA[mwl]-mwA[mwi]]))==2) { mwT:=[mwi,mwj,mwl]; }
      }
    }
  }
  if (size(mwT)==0) { return ["_texte","Ces points ne sont pas sur un meme cercle"]; }
  mwC:=mwcentrecerclecirconscrit(mwA[mwT[0]],mwA[mwT[1]],mwA[mwT[2]]);
  if (type(mwC[0])==string) { return mwC; }
  mwu:=mwA[mwT[0]]-mwC; mwR:=normal(mwpsl(mwu,mwu));
  if (mwd==3) { mwP:=mwplan(mwA[mwT[0]],mwprodvect(mwvecteur(mwA[mwT[0]],mwA[mwT[1]]),mwvecteur(mwA[mwT[0]],mwA[mwT[2]]))); }
  for mwp in mwA do
    mwu:=mwp-mwC;
    if (simplify(normal(mwpsl(mwu,mwu)-mwR))!=0) { return ["_texte","Ces points ne sont pas sur un meme cercle"]; }
    if (mwd==3) { if (simplify(normal(subst(mwexpr(mwP),[x,y,z],mwp)))!=0) { return ["_texte","Ces points ne sont pas sur un meme cercle"]; } }
  od;
  if (mwd==2) { return (x-mwC[0])^2+(y-mwC[1])^2=mwR; }
  return [(x-mwC[0])^2+(y-mwC[1])^2+(z-mwC[2])^2=mwR,mwP];
end
//---- naturetriangle (complexes.mac) : sommets nommés A, B, C dans l'ordre des arguments
mwnaturetriangle(mwA,mwB,mwC):={ local mwp,mwl,mwnoms,mwdroit,mwiso,mwk,mwu,mwv,mwk1,mwk2;
  mwp:=[mwcxz(mwA),mwcxz(mwB),mwcxz(mwC)]; mwnoms:=["A","B","C"];
  if (mwalignes(mwp[0],mwp[1],mwp[2])[1]=="vrai") { return ["_texte","les trois points sont alignes : ce n'est pas un triangle"]; }
  mwl:=[simplify(normal(abs(mwp[2]-mwp[1])^2)),simplify(normal(abs(mwp[0]-mwp[2])^2)),simplify(normal(abs(mwp[1]-mwp[0])^2))];
  if (normal(mwl[0]-mwl[1])==0 and normal(mwl[1]-mwl[2])==0) { return ["_texte","triangle equilateral"]; }
  mwdroit:=-1; mwiso:=-1;
  for (mwk:=0;mwk<3;mwk++) {
    mwk1:=irem(mwk+1,3); mwk2:=irem(mwk+2,3);
    mwu:=mwp[mwk1]-mwp[mwk]; mwv:=mwp[mwk2]-mwp[mwk];
    if (mwdroit<0 and normal(re(mwv/mwu))==0) { mwdroit:=mwk; }
    if (mwiso<0 and normal(mwl[mwk1]-mwl[mwk2])==0) { mwiso:=mwk; }
  }
  if (mwdroit>=0 and mwiso==mwdroit) { return ["_texte","triangle rectangle isocele en "+mwnoms[mwdroit]]; }
  if (mwdroit>=0) { return ["_texte","triangle rectangle en "+mwnoms[mwdroit]]; }
  if (mwiso>=0) { return ["_texte","triangle isocele en "+mwnoms[mwiso]]; }
  return ["_texte","triangle quelconque"];
}
//---- racinescarrees (complexes.mac) : [w, -w] en forme algébrique
mwracinescarrees(mwz0):={ local mww,mwr;
  mww:=mwformealgebrique(mwcxz(mwz0));
  if (normal(mww)==0) { return [0]; }
  mwr:=mwracinealg(mww);
  return [mwformealgebrique(mwr),mwformealgebrique(-mwr)];
}
//---- m^e pour m rationnel > 0 : produit de p^(entier) * p^(fraction de [0,1[) (Giac ne regroupe pas 2^(1/6)*sqrt(2)) ; p^(a/b) écrit (p^a)^(1/b)
mwcxpuiss(mwm,mwe):={ local mwf,mwr,mwj,mwk,mwE,mwN;
  if (mwm==0) { return 0; }
  mwr:=1;
  mwf:=ifactors(numer(mwm)); for (mwj:=0;mwj<size(mwf);mwj+=2) { mwE:=mwf[mwj+1]*mwe; mwN:=floor(mwE); mwr:=mwr*mwf[mwj]^mwN; if (mwE!=mwN) { mwr:=mwr*(mwf[mwj]^numer(mwE-mwN))^(1/denom(mwE-mwN)); } }
  mwf:=ifactors(denom(mwm)); for (mwj:=0;mwj<size(mwf);mwj+=2) { mwE:=-mwf[mwj+1]*mwe; mwN:=floor(mwE); mwr:=mwr*mwf[mwj]^mwN; if (mwE!=mwN) { mwr:=mwr*(mwf[mwj]^numer(mwE-mwN))^(1/denom(mwE-mwN)); } }
  return mwr;
}
//---- |w|^(1/n) (cos theta + i sin theta) en forme algébrique, theta multiple de pi/2, pi/3, pi/4 ou pi/6
mwcxpolaire(mww,mwn,mwth):={ local mwm,mwc,mws,mwr;
  mwr:=simplify(abs(mww)^(1/mwn)); mwc:=normal(cos(mwth)); mws:=normal(sin(mwth));
  mwm:=normal(abs(mww)^2);
  if (type(mwm)!=integer and type(mwm)!=rational) { return mwformealgebrique(mwr*(mwc+i*mws)); }
  return sign(mwc)*mwcxpuiss(normal(mwm*(mwc^2)^mwn),1/(2*mwn))+i*sign(mws)*mwcxpuiss(normal(mwm*(mws^2)^mwn),1/(2*mwn));
}
//---- racinesnieme (complexes.mac) : r^(1/n) e^(i (theta + 2 k pi)/n), k = 0 ... n-1 ; forme A : algébrique (comme Maxima, cos et sin ne sont calculés que pour les multiples de pi/2, pi/3, pi/4, pi/6)
mwracinesnieme:=proc() local mwA,mww,mwn,mwf,mwr,mwt,mwL,mwk,mwth,mwq;
  mwA:=tail(args);
  if (size(mwA)<2 or size(mwA)>3) { return ["_texte","racinesnieme(z, n) ou racinesnieme(z, n, A) pour la forme algebrique"]; }
  mww:=mwcxz(mwA[0]); mwn:=mwA[1]; mwf:="E";
  if (size(mwA)==3) {
    if (mwA[2]==A or mwA[2]=="A") { mwf:="A"; } else { if (mwA[2]==E or mwA[2]=="E") { mwf:="E"; } else {
      return ["_texte","racinesnieme : la forme est A (algebrique) ou E (exponentielle)"]; } }
  }
  if (type(mwn)!=integer or mwn<1) { return ["_texte","racinesnieme : n doit etre un entier naturel non nul"]; }
  if (mwcxnul(mww)) { return [0]; }
  if (mwf=="A" and mwn==2) { return mwracinescarrees(mww); }
  mwr:=simplify(abs(mww)^(1/mwn)); mwt:=mwargument(mww); mwL:=[];
  for (mwk:=0;mwk<mwn;mwk++) {
    mwth:=normal((mwt+2*mwk*pi)/mwn);
    if (mwf=="E") { if (mwth==0) { mwL:=append(mwL,mwr); } else { mwL:=append(mwL,["_expo",mwr,mwth]); } }
    else {
      mwq:=normal(mwth/pi);
      if (type(mwq)==integer or (type(mwq)==rational and member(denom(mwq),[2,3,4,6])>0)) { mwL:=append(mwL,mwcxpolaire(mww,mwn,mwth)); }
      else { mwL:=append(mwL,["_trigA",mwr,mwth]); }
    }
  }
  return mwL;
end
//---- axe passant par w dirigé par u (cx_axe de complexes.mac) : "(Ox)", "(Oy)" ou ["la droite d'equation ", ["_eqn","x",c]]
mwcxaxe(mww,mwu):={ local mwc,mws,mwx0,mwy0,mwm,mwp;
  mwc:=normal(re(mwu)); mws:=normal(im(mwu)); mwx0:=simplify(normal(re(mww))); mwy0:=simplify(normal(im(mww)));
  if (mwc==0) { if (mwx0==0) { return ["(Oy)"]; } return ["la droite d'equation ",["_eqn","x",mwx0]]; }
  mwm:=simplify(normal(mws/mwc)); mwp:=simplify(normal(mwy0-mwm*mwx0));
  if (mwm==0 and mwp==0) { return ["(Ox)"]; }
  if (mwm==0) { return ["la droite d'equation ",["_eqn","y",mwp]]; }
  return ["la droite d'equation ",["_eqn","y",mwm*x+mwp]];
}
//---- affixe écrite comme Maxima (a + i b), par traduction.js
mwcxpart(mwz):={ return ["_cx",normal(re(mwz)),normal(im(mwz))]; }
//---- centre (cx_ctr) : « de centre O » ou « de centre d'affixe w »
mwcxctr(mww):={ if (mwcxnul(mww)) { return ["de centre O"]; } return ["de centre d'affixe ",mwcxpart(mww)]; }
//---- naturetransformation (complexes.mac) : nature de z -> a z + b ou z -> a zbarre + b ; réponse écrite par traduction.js
mwnaturetransformation:=proc() local mwA,mwf,mwv,mwvb,mwL,mwg,mwx,mwa,mwb,mwm,mwt,mww,mwe,mwu;
  mwA:=tail(args);
  if (size(mwA)<1 or size(mwA)>2) { return ["_ntrans","naturetransformation(a*z+b) ou naturetransformation(a*zbarre+b)"]; }
  mwf:=mwA[0];
  if (mwesteq(mwf)) { mwf:=right(mwf); }
  if (size(mwA)==2) { mwv:=mwA[1]; }
  else {
    mwL:=lname(mwf); mwL:=remove(zbarre,mwL);
    if (member(z,mwL)>0 or size(mwL)==0 or member(zbarre,lname(mwf))>0) { mwv:=z; }
    else { if (size(mwL)==1) { mwv:=mwL[0]; } else { return ["_ntrans","naturetransformation : preciser la variable, par exemple naturetransformation(f, z)"]; } }
  }
  mwvb:=expr(string(mwv)+"barre");
  mwg:=expand(subst(mwf,mwvb=mwvarint));
  if (member(mwv,lname(mwg))>0 and member(mwvarint,lname(mwg))>0) { return ["_ntrans","naturetransformation : f doit s'ecrire a*z+b ou a*zbarre+b"]; }
  if (member(mwvarint,lname(mwg))>0) { mwx:=mwvarint; } else { mwx:=mwv; }
  if (degree(mwg,mwx)!=1 or member(mwx,lname(coeff(mwg,mwx,1)))>0) { return ["_ntrans","naturetransformation : f doit s'ecrire a*z+b ou a*zbarre+b, avec a non nul"]; }
  mwa:=mwformealgebrique(coeff(mwg,mwx,1)); mwb:=mwformealgebrique(coeff(mwg,mwx,0));
  mwm:=simplify(abs(mwa));
  if (mwx==mwv) {
    if (mwcxnul(mwa-1)) {
      if (mwcxnul(mwb)) { return ["_ntrans","identite"]; }
      return ["_ntrans","translation de vecteur d'affixe ",mwcxpart(mwb)];
    }
    mww:=mwformealgebrique(mwb/(1-mwa));
    if (mwcxnul(mwa+1)) { return ["_ntrans","symetrie centrale ",mwcxctr(mww)]; }
    if (mwcxreel(mwa)) { return ["_ntrans","homothetie ",mwcxctr(mww)," et de rapport ",mwa]; }
    mwt:=mwargument(mwa);
    if (normal(mwm-1)==0) { return ["_ntrans","rotation ",mwcxctr(mww)," et d'angle ",mwt]; }
    return ["_ntrans","similitude directe ",mwcxctr(mww),", de rapport ",mwm," et d'angle ",mwt];
  }
  mwe:=mwformealgebrique(mwa*conj(mwb)+mwb);
  if (mwcxnul(mwm+mwa)) { mwu:=i; } else { mwu:=mwformealgebrique(mwm+mwa); }
  if (normal(mwm-1)==0) {
    if (mwcxnul(mwe)) { return ["_ntrans","symetrie d'axe ",mwcxaxe(mwformealgebrique(mwb/2),mwu)]; }
    return ["_ntrans","symetrie glissee d'axe ",mwcxaxe(mwformealgebrique(mwb/2-mwe/4),mwu)," et de vecteur d'affixe ",mwcxpart(mwe/2)];
  }
  mww:=mwformealgebrique(mwe/(1-mwm^2));
  return ["_ntrans","similitude indirecte ",mwcxctr(mww),", de rapport ",mwm," et d'axe ",mwcxaxe(mww,mwu)];
end
//==== DENOMBREMENT (denombrement.mac) ====
//---- trianglepascal(n) : matrice des C(p,k), p = 0 ... n, cases vides au-dessus de la diagonale
mwtrianglepascal(mwn):={ local mwM,mwp,mwk,mwL;
  if (type(mwn)!=integer or mwn<0) { return ["_texte","trianglepascal(n) : n est un entier naturel"]; }
  if (mwn>30) { return ["_texte","trianglepascal : n est limite a 30 pour l'affichage"]; }
  mwM:=["_matrice"];
  for (mwp:=0;mwp<=mwn;mwp++) { mwL:=[]; for (mwk:=0;mwk<=mwn;mwk++) { if (mwk<=mwp) { mwL:=append(mwL,comb(mwp,mwk)); } else { mwL:=append(mwL,""); } } mwM:=append(mwM,mwL); }
  return mwM;
}
//---- lignepascal(n) : [C(n,0), ..., C(n,n)]
mwlignepascal(mwn):={ local mwk;
  if (type(mwn)!=integer or mwn<0) { return ["_texte","lignepascal(n) : n est un entier naturel"]; }
  return [seq(comb(mwn,mwk),mwk=0..mwn)];
}
//---- combinaisonfactorielle(n, k (, detail)) : écriture n!/(k!(n-k)!) non calculée, écrite par traduction.js
mwcombinaisonfactorielle:=proc() local mwA,mwn,mwk,mwd,mwm,mwv,mwnum,mwden,mwj,mwent;
  mwA:=tail(args);
  if (size(mwA)<2 or size(mwA)>3) { return ["_texte","combinaisonfactorielle(n, k) ou combinaisonfactorielle(n, k, detail)"]; }
  mwn:=mwA[0]; mwk:=mwA[1];
  if (size(mwA)==3 and mwA[2]!=detail) { return ["_texte","combinaisonfactorielle : le troisieme argument est detail"]; }
  mwent:=mwx->(type(mwx)==integer and mwx>=0);
  if ((type(evalf(mwn))==real and not(mwent(mwn))) or (type(evalf(mwk))==real and not(mwent(mwk)))) { return ["_texte","combinaisonfactorielle : n et k sont des entiers naturels"]; }
  if (mwent(mwn) and mwent(mwk) and mwk>mwn) { return ["_texte","combinaisonfactorielle : k est plus grand que n, la combinaison est nulle"]; }
  mwd:=normal(mwn-mwk);
  if (size(mwA)==2) { return ["_cfact",mwn,mwk,mwd]; }
  if (type(mwk)==integer and (type(mwn)==integer or type(mwd)!=integer)) { mwm:=mwk; } else { if (type(mwd)==integer) { mwm:=mwd; } else { return ["_cfact",mwn,mwk,mwd]; } }
  if (type(mwn)==integer) { mwm:=min(mwk,mwd); mwv:=comb(mwn,mwm); }
  else { mwv:=factor(product(mwn-mwj,mwj,0,mwm-1)/mwm!); }
  if (mwm<=1) { return ["_cfactd",mwn,mwk,mwd,[],[],mwv]; }
  mwnum:=[seq(normal(mwn-mwj),mwj=0..mwm-1)]; mwden:=[seq(mwm-mwj,mwj=0..mwm-1)];
  return ["_cfactd",mwn,mwk,mwd,mwnum,mwden,mwv];
end
//---- combinaisonfactorielledetail(n, k)
mwcombinaisonfactorielledetail(mwn,mwk):={ return mwcombinaisonfactorielle(mwn,mwk,detail); }
//---- arrangementfactorielle(n, k (, detail)) : n!/(n-k)! non calculé, écrit par traduction.js
mwarrangementfactorielle:=proc() local mwA,mwn,mwk,mwd,mwv,mwnum,mwj,mwent;
  mwA:=tail(args);
  if (size(mwA)<2 or size(mwA)>3) { return ["_texte","arrangementfactorielle(n, k) ou arrangementfactorielle(n, k, detail)"]; }
  mwn:=mwA[0]; mwk:=mwA[1];
  if (size(mwA)==3 and mwA[2]!=detail) { return ["_texte","arrangementfactorielle : le troisieme argument est detail"]; }
  mwent:=mwx->(type(mwx)==integer and mwx>=0);
  if ((type(evalf(mwn))==real and not(mwent(mwn))) or (type(evalf(mwk))==real and not(mwent(mwk)))) { return ["_texte","arrangementfactorielle : n et k sont des entiers naturels"]; }
  if (mwent(mwn) and mwent(mwk) and mwk>mwn) { return ["_texte","arrangementfactorielle : k est plus grand que n, il n'y a aucun arrangement"]; }
  mwd:=normal(mwn-mwk);
  if (size(mwA)==2 or type(mwk)!=integer) { return ["_afact",mwn,mwd]; }
  if (type(mwn)==integer) { mwv:=mwn!/mwd!; } else { mwv:=factor(product(mwn-mwj,mwj,0,mwk-1)); }
  if (mwk<=1) { return ["_afactd",mwn,mwd,[],mwv]; }
  mwnum:=[seq(normal(mwn-mwj),mwj=0..mwk-1)];
  return ["_afactd",mwn,mwd,mwnum,mwv];
end
//---- arrangementfactorielledetail(n, k)
mwarrangementfactorielledetail(mwn,mwk):={ return mwarrangementfactorielle(mwn,mwk,detail); }
//---- Cb(n, k) : coefficient binomial (écrit par binome)
mwCb(mwn,mwk):={ return comb(mwn,mwk); }
//---- binome(a, b, n) ou binome((a+b)^n) : (a+b)^n = Cb(n,0) a^n + ... écrit par traduction.js
mwbinome:=proc() local mwA,mwe,mwa,mwb,mwn,mwt;
  mwA:=tail(args);
  if (size(mwA)==1) {
    mwe:=mwA[0];
    if (string(sommet(mwe))!="'^'") { return ["_texte","binome((a+b)^n) ou binome(a, b, n)"]; }
    mwn:=[op(mwe)][1]; mwe:=[op(mwe)][0];
    if (string(sommet(mwe))!="'+'" or size([op(mwe)])!=2) { return ["_texte","binome((a+b)^n) ou binome(a, b, n)"]; }
    mwa:=[op(mwe)][0]; mwb:=[op(mwe)][1];
    if (string(sommet(mwa))=="'-'" or (type(mwa)==integer and mwa<0)) { mwt:=mwa; mwa:=mwb; mwb:=mwt; }
    if (type(evalf(mwa))==real and type(evalf(mwb))!=real) { mwt:=mwa; mwa:=mwb; mwb:=mwt; }
    if (type(mwa)==identifier and type(mwb)==identifier and string(mwb)<string(mwa)) { mwt:=mwa; mwa:=mwb; mwb:=mwt; }
  } else {
    if (size(mwA)!=3) { return ["_texte","binome((a+b)^n) ou binome(a, b, n)"]; }
    mwa:=mwA[0]; mwb:=mwA[1]; mwn:=mwA[2];
  }
  // exposant littéral (k, n+1…) supposé entier naturel : formule avec le signe somme, écrite par traduction.js
  if (type(mwn)!=integer and size(lname(mwn))>0) { return ["_binomesym",mwa,mwb,mwn]; }
  if (type(mwn)!=integer or mwn<0) { return ["_texte","binome : l'exposant n est un entier naturel"]; }
  return ["_binome",mwa,mwb,mwn];
end
//---- airepolygone (geometrie.mac) : aire d'un polygone du plan ou de l'espace (sommets dans l'ordre du contour)
mwairepolygone:=proc() local mwP,mwn,mwi,mwA,mwV,mwS,mwu,mwv,mws;
  mwP:=tail(args); mwn:=size(mwP);
  if (mwn<3) { error("airepolygone(M,N,P) : au moins trois sommets"); }
  for mwi from 0 to mwn-1 do if (type(mwP[mwi])!=vector or size(mwP[mwi])!=size(mwP[0]) or (size(mwP[0])!=2 and size(mwP[0])!=3)) { error("airepolygone : les sommets sont des points du plan ou de l espace"); } od;
  mwA:=mwP[0]; mwV:=[]; for mwi from 1 to mwn-1 do mwV:=append(mwV,mwP[mwi]-mwA); od;
  if (size(mwA)==2) {
    mws:=0; for mwi from 0 to mwn-3 do mws:=mws+mwV[mwi][0]*mwV[mwi+1][1]-mwV[mwi][1]*mwV[mwi+1][0]; od;
    return normal(abs(normal(mws))/2);
  }
  mwS:=[0,0,0];
  for mwi from 0 to mwn-3 do mwu:=mwV[mwi]; mwv:=mwV[mwi+1];
    mwS:=mwS+[mwu[1]*mwv[2]-mwu[2]*mwv[1],mwu[2]*mwv[0]-mwu[0]*mwv[2],mwu[0]*mwv[1]-mwu[1]*mwv[0]]; od;
  mwS:=normal(mwS);
  for mwu in mwV do if (normal(mwu[0]*mwS[0]+mwu[1]*mwS[1]+mwu[2]*mwS[2])!=0) { error("airepolygone : les sommets ne sont pas coplanaires"); } od;
  return normal(sqrt(normal(mwS[0]^2+mwS[1]^2+mwS[2]^2))/2);
end
//---- volumepolyedre (geometrie.mac) : polyèdre convexe découpé en tétraèdres de sommet le premier point
mwvpsigne(mwx):={ if (normal(mwx)==0) { return 0; } if (evalf(mwx)>0) { return 1; } return -1; }
//---- vptetras (geometrie.mac, vp_tetras) : tetraedres [0,i,j,k] (indices a partir de 0) ; -1 : sommets coplanaires ; -2 : coordonnees non numeriques
mwvptetras(mwP):={ local mwn,mwi,mwj,mwk,mwm,mwN,mws,mwf,mwF,mwT,mwc,mwu,mww,mwa,mwo,mwt,mwq,mwp,mwx;
  mwn:=size(mwP);
  if (mwn==4) { if (normal(dot(cross(mwP[1]-mwP[0],mwP[2]-mwP[0]),mwP[3]-mwP[0]))==0) { return -1; } return [[0,1,2,3]]; }
  for mwp in mwP do for mwx in mwp do if (type(evalf(mwx))!=DOM_FLOAT and type(evalf(mwx))!=integer) { return -2; } od; od;
  mwF:=[];
  for (mwi:=0;mwi<mwn;mwi++) { for (mwj:=mwi+1;mwj<mwn;mwj++) { for (mwk:=mwj+1;mwk<mwn;mwk++) {
    mwN:=normal(cross(mwP[mwj]-mwP[mwi],mwP[mwk]-mwP[mwi]));
    if (mwN!=[0,0,0]) {
      mws:=[]; for (mwm:=0;mwm<mwn;mwm++) { mws:=append(mws,mwvpsigne(dot(mwN,mwP[mwm]-mwP[mwi]))); }
      if (not(member(1,mws)>0 and member(-1,mws)>0)) {
        mwf:=[]; for (mwm:=0;mwm<mwn;mwm++) { if (mws[mwm]==0) { mwf:=append(mwf,mwm); } }
        if (member(mwf,mwF)==0) { mwF:=append(mwF,mwf); }
      }
    }
  } } }
  if (size(mwF)==0) { return -1; }
  mwT:=[];
  for mwf in mwF do if (member(0,mwf)==0) {
    mwc:=[0,0,0]; for mwm in mwf do mwc:=mwc+mwP[mwm]; od; mwc:=normal(mwc/size(mwf));
    mwu:=mwP[mwf[0]]-mwc;
    mww:=cross(cross(mwP[mwf[1]]-mwP[mwf[0]],mwP[mwf[2]]-mwP[mwf[0]]),mwu);
    mwa:=[]; for mwm in mwf do mwa:=append(mwa,evalf(arg(evalf(dot(mwP[mwm]-mwc,mwu))+i*evalf(dot(mwP[mwm]-mwc,mww))))); od;
    mwo:=[]; mwq:=mwa;
    for (mwj:=0;mwj<size(mwf);mwj++) { mwk:=0; for (mwi:=1;mwi<size(mwq);mwi++) { if (mwq[mwi]<mwq[mwk]) { mwk:=mwi; } } mwo:=append(mwo,mwk); mwq[mwk]:=1000; }
    for (mwj:=1;mwj<size(mwo)-1;mwj++) { mwt:=sort([mwf[mwo[0]],mwf[mwo[mwj]],mwf[mwo[mwj+1]]]); mwT:=append(mwT,[0,mwt[0],mwt[1],mwt[2]]); }
  } od;
  return mwT;
}
//---- volumepolyedre (valeur)
mwvolumepolyedre:=proc() local mwP,mwp,mwT,mwt,mwv;
  mwP:=tail(args);
  if (size(mwP)<4) { error("volumepolyedre(A,B,C,D) : au moins quatre points de l espace"); }
  for mwp in mwP do if (type(mwp)!=vector or size(mwp)!=3) { error("volumepolyedre(A,B,C,D) : au moins quatre points de l espace"); } od;
  mwT:=mwvptetras(mwP);
  if (mwT==-1) { return 0; }
  if (mwT==-2) { error("volumepolyedre : coordonnees numeriques pour plus de quatre sommets"); }
  mwv:=0; for mwt in mwT do mwv:=mwv+abs(normal(dot(cross(mwP[mwt[1]]-mwP[0],mwP[mwt[2]]-mwP[0]),mwP[mwt[3]]-mwP[0]))); od;
  return normal(mwv/6);
end
//---- integrer (analyse.mac) : primitive F(x)+c, primitive telle que F(a)=b, integrale de a a b
mwintprim(mwf,mwx):={ local mwg;
  mwg:=subst(integrate(subst(mwf,mwx=mwvarint),mwvarint),mwvarint=mwx);
  if (mwnoncalculee(mwg)) { error("integrer : pas de primitive trouvee pour "+string(mwf)); }
  return mwg;
}
//---- mwdiffl : dérivée diff(f,x,n) d'ordre littéral (Giac lirait diff(f,x,j) comme une dérivée par rapport à x puis à j) ;
// laissée non calculée tant que n n'est pas un entier, calculée quand on la réévalue (24/11/2026)
mwdiffl:=proc(mwf,mwx,mwn)
  if (type(mwn)==integer) { if (mwn<0) { error("diff : l'ordre de derivation doit etre un entier positif"); } return diff(mwf,mwx,mwn); }
  return 'mwdiffl'(mwf,mwx,mwn);
end
//---- mwintegrale : intégrale laissée non calculée par mwintegrer (pas de primitive) ; recalculée quand on la réévalue
// (après une substitution : n remplacé par un entier, matrice(…, i, …), etc.)
mwintegrale:=proc(mwf,mwx,mwa,mwb) local mwg;
  mwg:=subst(integrate(subst(mwf,mwx=mwvarint),mwvarint),mwvarint=mwx);
  if (mwnoncalculee(mwg)) { return 'mwintegrale'(mwf,mwx,mwa,mwb); }
  return mwintegrer(mwf,mwx,mwa,mwb);
end
//---- integrer (valeur)
mwintegrer:=proc() local mwA,mwn,mwf,mwx,mwL,mwg,mwa,mwb,mwr;
  mwA:=tail(args); mwn:=size(mwA);
  if (mwn==0 or mwn>4) { error("integrer(f(x),x), integrer(f(x),x,[a,b]) ou integrer(f(x),x,a,b)"); }
  mwf:=mwA[0];
  if (mwn==4 or (mwn==3 and type(mwA[2])==vector) or (mwn==2 and type(mwA[1])!=vector)) { mwx:=mwA[1]; mwA:=tail(tail(mwA)); }
  else { mwL:=lname(mwf); if (member(x,mwL)>0 or size(mwL)==0) { mwx:=x; } else { mwx:=mwL[0]; } mwA:=tail(mwA); }
  // primitive formelle calculée par traduction.js (fonctions non définies) : F(x)+c ou F(b)-F(a)
  if (mwestprimconnue(mwf)) { mwg:=mwf[1];
    if (size(mwA)==0) { if (member(c,lname(mwg))>0) { return mwg+k; } return mwg+c; }
    if (size(mwA)==2) { return simplify(mwsubstf(mwg,mwx,mwA[1])-mwsubstf(mwg,mwx,mwA[0])); }
    error("integrer : avec une fonction non definie, utiliser integrer(f(x),x) ou integrer(f(x),x,a,b)"); }
  // integrale de a a b sans primitive : laissee non calculee (mwintegrale, relue integrate par traduction.js), comme analyse.mac
  if (size(mwA)==2) { mwg:=subst(integrate(subst(mwf,mwx=mwvarint),mwvarint),mwvarint=mwx); if (mwnoncalculee(mwg)) { return 'mwintegrale'(mwf,mwx,mwA[0],mwA[1]); } }
  mwg:=mwintprim(mwf,mwx);
  if (size(mwA)==0) { if (member(c,lname(mwf))>0) { return mwg+k; } return mwg+c; }
  if (size(mwA)==1) { mwa:=mwA[0][0]; mwb:=mwA[0][1]; return mwg+simplify(mwb-subst(mwg,mwx=mwa)); }
  mwa:=mwA[0]; mwb:=mwA[1];
  mwr:=subst(integrate(subst(mwf,mwx=mwvarint),mwvarint,mwa,mwb),mwvarint=mwx);
  if (mwnoncalculee(mwr)) { mwr:=subst(mwg,mwx=mwb)-subst(mwg,mwx=mwa); }
  // bornes litterales et exponentielles : forme developpee (7*a/2-e^a/2+e^-a/2), comme Maxima
  if (size(lname(mwr))>0 and inString(string(mwr),"exp")>=0) { return expand(lin(expand(subst(mwg,mwx=mwb)-subst(mwg,mwx=mwa)))); }
  return ratnormal(simplify(mwr));
end
//---- valeurapprochee (nombres.mac) : valeur approchee avec n chiffres apres la virgule (0 defaut, 1 arrondi, 2 exces)
mwvaun(mwx,mwn,mwm):={ local mwt,mwk,mwy,mwr;
  if (type(mwx)==vector) { mwr:=[]; for mwy in mwx do mwr:=append(mwr,mwvaun(mwy,mwn,mwm)); od; return mwr; }
  if (type(mwx)==DOM_FLOAT) { mwx:=exact(mwx); }
  if (type(evalf(mwx))!=DOM_FLOAT and type(mwx)!=integer and type(mwx)!=rational) { return mwx; }
  mwt:=mwx*10^mwn;
  if (mwm==0) { mwk:=floor(mwt); } else { if (mwm==2) { mwk:=ceil(mwt); } else { if (evalf(mwt)>=0) { mwk:=floor(mwt+1/2); } else { mwk:=-floor(-mwt+1/2); } } }
  if (mwn==0) { return mwk; }
  return evalf(mwk/10^mwn);
}
//---- valeurapprochee (appel)
mwvaleurapprochee:=proc() local mwA,mwl,mwm,mwn,mwx;
  mwA:=tail(args); mwl:=size(mwA); mwm:=1;
  if (mwl<2) { error("valeurapprochee(x,n), valeurapprochee(x,n,defaut) ou valeurapprochee(x,n,exces)"); }
  if (mwl>=3 and type(mwA[mwl-1])==integer and mwA[mwl-1]>=0 and mwA[mwl-1]<=2 and type(mwA[mwl-2])==integer and mwA[mwl-2]>=0) { mwm:=mwA[mwl-1]; mwA:=left(mwA,mwl-1); mwl:=mwl-1; }
  mwn:=mwA[mwl-1];
  if (type(mwn)!=integer or mwn<0) { error("valeurapprochee : le nombre de chiffres apres la virgule est un entier positif"); }
  if (mwl==2) { mwx:=mwA[0]; } else { mwx:=left(mwA,mwl-1); }
  return mwvaun(mwx,mwn,mwm);
end
//==== Fonctions Maxima ajoutées le 29/10/2026 (diff, integrate, taylor, arithmétique, listes…) ====
//---- facteurs premiers d'un entier positif, écrits comme Maxima : 2^3*3^2*5
mwfactentier(mwn):={ local mwF,mwj,mws;
  if (mwn==1) { return "1"; }
  mwF:=ifactors(mwn); mws:="";
  for (mwj:=0;mwj<size(mwF);mwj+=2) {
    if (mws!="") { mws:=mws+"*"; }
    mws:=mws+string(mwF[mwj]); if (mwF[mwj+1]>1) { mws:=mws+"^"+string(mwF[mwj+1]); }
  }
  return mws;
}
//---- factor (Maxima) : un nombre entier ou rationnel est décomposé en facteurs premiers (factor(360) = 2^3*3^2*5)
mwfactor(mwe):={ local mwp,mwq,mws,mwd;
  if (type(mwe)!=integer and type(mwe)!=rational) { return factor(mwe); }
  if (mwe==0) { return 0; }
  mwp:=abs(numer(mwe)); mwq:=denom(mwe);
  if (mwp==1 and mwq==1) { return mwe; }
  mws:=mwfactentier(mwp);
  // écriture de Maxima : 3/2^2, (2^2*3)/(5*7)
  if (mwq!=1) { mwd:=mwfactentier(mwq); if (size(ifactors(mwq))>2) { mwd:="("+mwd+")"; } if (size(ifactors(mwp))>2) { mws:="("+mws+")"; } mws:=mws+"/"+mwd; }
  if (mwe<0) { mws:="-"+mws; }
  return ["_brut",mws];
}
//---- ifactors (Maxima) : [[2,3],[3,2],[5,1]]
mwifactors(mwn):={ local mwF,mwj,mwr;
  if (type(mwn)!=integer or mwn<1) { error("ifactors : il faut un entier positif."); }
  if (mwn==1) { return [[1,1]]; }
  mwF:=ifactors(mwn); mwr:=[];
  for (mwj:=0;mwj<size(mwF);mwj+=2) { mwr:=append(mwr,[mwF[mwj],mwF[mwj+1]]); }
  return mwr;
}
//---- divisors (Maxima) : ensemble des diviseurs positifs
mwdivisors(mwn):={
  if (type(mwn)!=integer or mwn==0) { error("divisors : il faut un entier non nul."); }
  return mwensemble(idivis(abs(mwn)));
}
//---- primep (Maxima) : true ou false
mwprimep(mwn):={ if (type(mwn)!=integer) { return false; } if (mwn<2) { return false; } return isprime(mwn); }
//---- next_prime, prev_prime (Maxima)
mwnextprime(mwn):={ return nextprime(mwn); }
//---- prevprime
mwprevprime(mwn):={ if (mwn<=2) { error("prev_prime : il faut un entier superieur a 2."); } return prevprime(mwn); }
//---- isqrt (Maxima) : partie entière de la racine carrée d'un entier
mwisqrt(mwn):={ if (type(mwn)!=integer or mwn<0) { error("isqrt : il faut un entier positif."); } return floor(sqrt(mwn)); }
//---- diff (Maxima) : diff(f,x), diff(f,x,n), diff(f,x,n,y,m)
mwdiff:=proc() local mwA,mwf,mwi,mwn,mwv;
  mwA:=tail(args);
  if (size(mwA)<2) { error("diff(f,x) ou diff(f,x,n) : il faut donner la variable."); }
  mwf:=mwA[0]; mwi:=1;
  while (mwi<size(mwA)) {
    mwn:=1; mwv:=mwA[mwi];
    if (type(mwv)!=identifier) { error("diff(f,x,n) : x est une variable."); }
    if (mwi+1<size(mwA) and type(mwA[mwi+1])==integer) { mwn:=mwA[mwi+1]; mwi:=mwi+2; } else { mwi:=mwi+1; }
    if (mwn<0) { error("diff : l'ordre de derivation est un entier positif."); }
    if (mwn>0) { mwf:=subst(diff(subst(mwf,mwv=mwvarder),mwvarder$mwn),mwvarder=mwv); }
  }
  return mwf;
end
//---- ln(abs(u)) -> ln(u)
mwlnsa(mwu):={ if (type(mwu)!=identifier and type(mwu)!=integer and sommet(mwu)==abs) { return ln(op(mwu)); } return ln(mwu); }
//---- integrate (Maxima) : primitive (sans constante) ou intégrale de a à b
mwintegrate:=proc() local mwA,mwr,mwf,mwg;
  mwA:=tail(args);
  if (size(mwA)!=2 and size(mwA)!=4) { error("integrate(f,x) ou integrate(f,x,a,b)"); }
  if (type(mwA[1])!=identifier) { error("integrate(f,x) : x est une variable."); }
  if (size(mwA)==2) {
    // primitive sans constante ; ln|u| s'écrit ln(u), comme Maxima
    mwg:=eval(subst(mwintprim(mwA[0],mwA[1]),ln=mwlnsa)); mwf:=factor(mwg);
    if (sommet(mwg)=='+' and sommet(mwf)=='*' and size(string(mwf))<size(string(mwg))) { return mwf; }
    return mwg;
  }
  mwr:=subst(integrate(subst(mwA[0],mwA[1]=mwvarint),mwvarint,mwA[2],mwA[3]),mwvarint=mwA[1]);
  return ratnormal(simplify(mwr));
end
//---- taylor (Maxima) : taylor(f,x,a,n), développement limité sans le reste
mwtaylor(mwf,mwx,mwa,mwn):={ local mwP,mwr,mwk,mwc;
  if (type(mwn)!=integer or mwn<0) { error("taylor(f,x,a,n) : n est un entier positif."); }
  if (type(mwx)!=identifier) { error("taylor(f,x,a,n) : x est une variable."); }
  mwP:=expand(subst(series(subst(mwf,mwx=mwvarser),mwvarser=mwa,mwn,polynom),mwvarser=mwh+mwa)); mwr:=["_serie"];
  for (mwk:=0;mwk<=mwn;mwk++) {
    mwc:=simplify(coeff(mwP,mwh,mwk));
    if (mwc!=0) { if (mwk==0) { mwr:=append(mwr,mwc); } else { if (mwa==0) { mwr:=append(mwr,mwc*mwx^mwk); } else { mwr:=append(mwr,mwc*(mwx-mwa)^mwk); } } }
  }
  if (size(mwr)==1) { return 0; }
  return mwr;
}
//---- trigsimp (Maxima) : simplification avec sin^2+cos^2=1
mwtrigsimp(mwe):={ local mwr,mwc,mwt,mwE;
  // comme Maxima : tan est écrit avec sin et cos, puis sin^2+cos^2=1 ; on garde l'écriture la plus courte
  mwE:=tan2sincos(mwe); mwr:=tan2sincos(simplify(mwE));
  mwc:=[mwE,tan2sincos(simplify(trigsin(mwE))),tan2sincos(simplify(trigcos(mwE))),tan2sincos(normal(mwE))];
  for mwt in mwc do if (size(string(mwt))<size(string(mwr))) { mwr:=mwt; } od;
  return mwr;
}
//---- partfrac (Maxima) : décomposition en éléments simples
mwpartfrac:=proc() local mwA,mwv;
  mwA:=tail(args);
  if (size(mwA)>1) { mwv:=mwA[1]; } else { mwv:=lname(mwA[0]); if (size(mwv)!=1) { error("partfrac(f,x) : il faut donner la variable."); } mwv:=mwv[0]; }
  return partfrac(mwA[0],mwv);
end
//---- variable principale d'un polynôme (x de préférence)
mwvarprinc(mwL):={ local mwv;
  mwv:=lname(mwL);
  if (size(mwv)==0) { return x; }
  if (member(x,mwv)>0) { return x; }
  return mwv[0];
}
//---- coeff (Maxima) : coeff(p,x,n), coeff(p,x) (n = 1), coeff(p,x^n)
mwcoeff:=proc() local mwA,mwv,mwn,mwp;
  mwA:=tail(args);
  if (size(mwA)<2) { error("coeff(p,x,n)"); }
  mwp:=expand(mwA[0]); mwv:=mwA[1]; mwn:=1;
  if (size(mwA)>2) { mwn:=mwA[2]; }
  if (type(mwv)!=identifier and sommet(mwv)=='^' and type(op(mwv)[0])==identifier and type(op(mwv)[1])==integer) { mwn:=mwn*op(mwv)[1]; mwv:=op(mwv)[0]; }
  if (type(mwv)!=identifier) { error("coeff(p,x,n) : x est une variable."); }
  if (mwn==0) { return expand(subst(mwp,mwv=0)); }
  return expand(coeff(mwp,mwv,mwn));
end
//---- hipow, lopow (Maxima) : plus grand et plus petit exposant de x dans l'expression développée
mwhipow(mwp,mwv):={ return degree(expand(mwp),mwv); }
//---- lopow
mwlopow(mwp,mwv):={ return ldegree(expand(mwp),mwv); }
//---- num, denom (Maxima)
mwnum(mwe):={ return numer(mwe); }
//---- denom
mwdenom(mwe):={ return denom(mwe); }
//---- divide (Maxima) : [quotient, reste] ; quotient, remainder
mwdivide:=proc() local mwA,mwv;
  mwA:=tail(args);
  if (size(mwA)>2) { mwv:=mwA[2]; } else { mwv:=mwvarprinc([mwA[0],mwA[1]]); }
  if (type(mwA[0])==integer and type(mwA[1])==integer) { return [iquo(mwA[0],mwA[1]),irem(mwA[0],mwA[1])]; }
  return [expand(quo(mwA[0],mwA[1],mwv)),expand(rem(mwA[0],mwA[1],mwv))];
end
//---- quotient
mwquotient:=proc() return mwdivide(op(tail(args)))[0]; end
//---- remainder
mwremainder:=proc() return mwdivide(op(tail(args)))[1]; end
//---- valeurs propres (Maxima eigenvalues) : [[valeurs],[multiplicités]], dans l'ordre de solve
mweigenvalues(mwM):={ local mwS,mwV,mwm,mwv,mwi,mwp,mwz;
  if (!mwestmatrice(mwM) or size(mwM)!=size(mwM[0])) { error("eigenvalues : il faut une matrice carree."); }
  mwp:=charpoly(mwM,mwvp); mwS:=solve(mwp=0,mwvp); mwV:=[]; mwm:=[];
  for mwv in mwS do
    mwz:=mwp; mwi:=0;
    while (simplify(subst(mwz,mwvp=mwv))==0) { mwz:=normal(quo(mwz,mwvp-mwv,mwvp)); mwi:=mwi+1; }
    mwV:=append(mwV,simplify(mwv)); mwm:=append(mwm,mwi);
  od;
  return [mwV,mwm];
}
//---- vecteurs propres (Maxima eigenvectors) : [[valeurs],[multiplicités]], puis pour chaque valeur une base
//     du sous-espace propre, chaque vecteur ayant 1 pour première coordonnée non nulle
//---- eigenvectors
mweigenvectors(mwM):={ local mwE,mwB,mwR,mwv,mwk,mwb,mwj,mwn,mwc;
  mwE:=mweigenvalues(mwM); mwn:=size(mwM); mwR:=[];
  for mwv in mwE[0] do
    mwB:=ker(mwM-mwv*idn(mwn)); mwk:=[];
    for mwb in mwB do
      mwc:=0; mwj:=0; while (mwc==0 and mwj<mwn) { mwc:=simplify(mwb[mwj]); mwj:=mwj+1; }
      mwk:=append(mwk,map(mwb,mwt->simplify(mwt/mwc)));
    od;
    mwR:=append(mwR,mwk);
  od;
  return [mwE,concat(["_liste"],mwR)];
}
//---- charpoly (Maxima) : polynôme caractéristique det(M - x I), développé
mwcharpoly(mwM,mwx):={
  if (!mwestmatrice(mwM) or size(mwM)!=size(mwM[0])) { error("charpoly : il faut une matrice carree."); }
  return expand(det(mwM-mwx*idn(size(mwM))));
}
//---- listes (Maxima) : first, last, rest, reverse, append, sort, lmax, lmin, lsum
mwfirst(mwL):={ if (size(mwL)==0) { error("first : liste vide."); } return mwL[0]; }
//---- last
mwlast(mwL):={ if (size(mwL)==0) { error("last : liste vide."); } return mwL[size(mwL)-1]; }
//---- rest
mwrest:=proc() local mwA,mwL,mwn;
  mwA:=tail(args); mwL:=mwA[0]; mwn:=1;
  if (size(mwA)>1) { mwn:=mwA[1]; }
  if (mwn>=0) { return mid(mwL,mwn); }
  return left(mwL,size(mwL)+mwn);
end
//---- reverse
mwreverse(mwL):={ return revlist(mwL); }
//---- append
mwappend:=proc() local mwA,mwr,mwL;
  mwA:=tail(args); mwr:=[];
  for mwL in mwA do mwr:=concat(mwr,mwL); od;
  return mwr;
end
//---- sort
mwsort(mwL):={ return sort(mwL); }
//---- lmax
mwlmax(mwL):={ return max(op(mwL)); }
//---- lmin
mwlmin(mwL):={ return min(op(mwL)); }
//---- lsum
mwlsum(mwe,mwv,mwL):={ local mws,mwt; mws:=0; for mwt in mwL do mws:=mws+subst(mwe,mwv=mwt); od; return normal(mws); }
//---- lhs, rhs (Maxima) : membres d'une équation
mwlhs(mwe):={ if (type(mwe)!=identifier and sommet(mwe)=='=') { return left(mwe); } return mwe; }
//---- rhs
mwrhs(mwe):={ if (type(mwe)!=identifier and sommet(mwe)=='=') { return right(mwe); } return 0; }
//---- at (Maxima) : at(expression, x=a) ou at(expression, [x=a, y=b])
mwat(mwe,mwS):={ return normal(subst(mwe,mwS)); }
//---- round, truncate, signum (Maxima)
mwround(mwx):={ local mwr;
  // comme Maxima : un nombre à mi-chemin est arrondi à l'entier pair (round(2.5) = 2, round(3.5) = 4)
  mwr:=floor(mwx+1/2); if (mwx+1/2==mwr and irem(mwr,2)!=0) { mwr:=mwr-1; } return mwr;
}
//---- truncate
mwtruncate(mwx):={ if (evalf(mwx)>=0) { return floor(mwx); } return -floor(-mwx); }
//---- programmes personnels : résultat (valeur, ou tableau des lignes affichées)
mwprogfin(mwr,mwaff):={ local mwm,mwl,mwk,mwT;
  if (size(mwaff)>0) {
    mwm:=max(map(mwaff,mwl->size(mwl))); mwT:=[];
    for mwl in mwaff do for (mwk:=size(mwl);mwk<mwm;mwk++) { mwl:=append(mwl,""); } mwT:=append(mwT,mwl); od;
    return concat(["_matrice"],mwT);
  }
  if (type(mwr)==string and mwr=="_rien") { return ["_texte","programme : pas de resultat (terminer par la valeur a donner)"]; }
  return mwr;
}
//---- endcons, cons (listes de Maxima)
mwendcons(mwx,mwL):={ return append(mwL,mwx); }
//---- cons
mwcons(mwx,mwL):={ return prepend(mwL,mwx); }
//---- random (Maxima) : random(n) entier de 0 a n-1, random(x) reel dans [0;x[
mwrandom(mwx):={
  if (type(mwx)==DOM_INT) { if (mwx<=0) { return ["_texte","random : l entier doit etre strictement positif"]; } return rand(mwx); }
  if (type(mwx)==DOM_FLOAT and mwx>0) { return mwx*rand(0,1); }
  return ["_texte","random : random(n) avec n entier, ou random(1.0) pour un reel au hasard"];
}
`;
  if (typeof module === 'object' && module.exports) module.exports = SOURCE; else racine.MW_MACROS_GIAC = SOURCE;
})(typeof window !== 'undefined' ? window : globalThis);
