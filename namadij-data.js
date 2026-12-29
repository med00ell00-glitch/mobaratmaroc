'use strict';

// نماذج امتحانات المباريات السابقة. النص منقول كما هو من ورقة الامتحان التي تحمل اسم الإدارة وتاريخ المباراة.
// الكتابة: "# " عنوان، "- " نقطة، "1. " سؤال، "a) " اختيار، "| .. |" جدول (أول سطر هو العناوين)، "> " نص منقول، "! " ملاحظة منا،
// l: لغة الأسئلة إذا كانت العناوين وحدها بلغة أخرى. "@ar" / "@fr" تبدل لغة ما بعدها، وما بين سطري ~~~ كود. لا تزد ورقة بلا اسم إدارة أو بلا تاريخ ظاهر عليها.
const R = String.raw;
const EDU = ['وزارة التربية الوطنية', 'Ministère de l’Éducation nationale'];
const JUS = ['وزارة العدل', 'Ministère de la Justice'];
const FIN = ['وزارة الاقتصاد والمالية', 'Ministère de l’Économie et des Finances'];
const IT = ['المعلوميات', 'Informatique'];

module.exports = [
  {
    id: 'finances-techniciens-3e-grade-sujet-general-2014', s: 'finance', org: FIN, date: '2014-12-28', dur: 2, coef: 2,
    t: ['تقنيون من الدرجة الثالثة', 'Techniciens de 3e grade'], sp: ['اختبار كتابي عام', 'Épreuve générale'],
    body: R`
@ar
اختبار كتابي عام: يتعلق بموضوع ذي طابع عام.
اكتبوا حسب اختياركم باللغة العربية أو الفرنسية، في أحد الموضوعين التاليين:
1. تحتل ظاهرة الشبكات الاجتماعية مكانة راجحة في حياتنا اليومية، حيث أصبحت تشكل أداة هامة للتواصل والتغيير. ما هي في رأيكم الآثار الاجتماعية والاقتصادية لهذه الظاهرة؟
2. انخرط المغرب خلال السنوات الأخيرة في سياسة طموحة للأوراش الكبرى والمهيكلة. ما هي في رأيكم الآثار المتوقعة لهذه السياسة على النمو الاقتصادي والاجتماعي للبلاد؟
@fr
Traiter selon votre choix, en arabe ou en français, l’un des sujets suivants :
1. Le phénomène des réseaux sociaux occupe aujourd’hui une place prépondérante dans notre vie quotidienne. Ces réseaux constituent un outil majeur de communication et de changement. Quel est à votre avis l’impact socio-économique de ce phénomène ?
2. Le Maroc a entrepris ces dernières années une politique ambitieuse de grands chantiers structurants. Quel est à votre avis l’impact de cette politique sur le développement socio-économique du pays ?`
  },
  {
    id: 'finances-techniciens-3e-grade-gestion-comptabilite-2014', s: 'finance', org: FIN, date: '2014-12-28', dur: 3, coef: 4,
    t: ['تقنيون من الدرجة الثالثة', 'Techniciens de 3e grade'], sp: ['تدبير المقاولات والمحاسبة والمالية', 'Gestion, comptabilité, finance et fiscalité'],
    body: R`
@fr
Épreuve n° 2. Spécialité : gestion d’entreprise ; gestion comptable ; finance - fiscalité et techniques comptables.
Répondre aux questions ci-après en précisant le numéro de la question et la lettre correspondante à la réponse de votre choix (exemple : Question 80, Réponse b).
1. A quel principe correspond cette affirmation : « il faut comptabiliser les opérations dès la réception des factures » :
a) Principe de prudence
b) Principe des droits constatés
c) Principe d’indépendance des exercices
2. Les documents de synthèse sont :
a) La balance et le livre-journal
b) Le bilan et le compte de produits et de charges
c) Le Grand livre et les comptes de produits et de charges
3. Parmi ces éléments, lequel ne rentre pas dans le calcul du fonds de roulement :
a) Capitaux propres
b) Dettes à court terme
c) Immobilisations corporelles
4. Cocher la ou les charge(s) non déductible(s), en matière de TVA, pour l’entreprise :
a) Les frais de transport
b) Les frais d’emballages non récupérables
c) Les acquisitions des locaux non liés à l’exploitation
5. Le compte bancaire de l’entreprise apparait s’il est à découvert :
a) A la trésorerie actif
b) A la trésorerie passif
c) Au financement permanent
6. Report à nouveau débiteur signifie :
a) Des bénéfices reportés dans l’attente d’une décision définitive de distribution ou de mise en réserve
b) Des bénéfices distribués sous forme de dividendes
c) Des pertes des exercices antérieurs reportés dans l’attente de bénéfices pour les compenser
7. Parmi les termes ci-dessous, lequel ne figure pas parmi les principes fondamentaux de la comptabilité tels que définis par le CGNC (Code Général de Normalisation Comptable) :
a) Coût historique
b) Importance significative
c) Régularité
8. Parmi les comptes de régularisation suivants, lequel est-il retracé au passif du bilan :
a) Produits constatés d’avance
b) Charges constatées d’avance
c) Charges à répartir sur plusieurs exercices
9. La comptabilité analytique permet de :
a) Déterminer l’assiette fiscale
b) Produire des preuves entre commerçants en justice
c) Localiser les zones de performance et de non performance au sein d’une entreprise
10. Les immobilisations sont-elles évaluées au bilan à :
a) Leur valeur résiduelle
b) L’amortissement
c) Leur valeur d’origine
11. Quelle distinction éventuelle pourrait-on faire entre les provisions et les amortissements :
a) Il n’y a pas de différences puisqu’il s’agit de deux appellations de la même notion
b) Les provisions correspondent à des pertes potentielles ou prévisibles alors que les amortissements traduisent des dépréciations effectives
c) Les amortissements concernent uniquement les immobilisations alors que les provisions concernent uniquement les stocks
12. Le(s)quel(s) de ces éléments ne fait (font) pas partie de l’actif du bilan :
a) Les stocks
b) Les capitaux propres
c) Les immobilisations
13. Le Conseil Economique et Social et Environnemental est un organe :
a) Exécutif
b) Législatif
c) Consultatif
14. La balance commerciale est :
a) Le compte statistique qui retrace l’ensemble des échanges de marchandises entre un pays et le reste du monde
b) La différence entre les importations et les exportations
c) Le compte statistique qui retrace l’ensemble des relations économiques effectuées durant une année entre un pays et le reste du monde
15. Bank Al-Maghrib utilise un taux :
a) Protecteur
b) Directeur
c) Conducteur
16. L’endossement d’un effet de commerce permet de :
a) Vendre l’effet à sa banque avant la date de l’échéance
b) Transférer la propriété de l’effet d’une personne à une autre
c) Encaisser à sa date d’échéance moyennant rémunération
17. Le système de retraite de la Caisse Marocaine des Retraites est un système de :
a) Répartition
b) Capitalisation
c) Mixte
18. Qu’est ce que l’inflation ?
a) Une augmentation du PIB
b) Une baisse du coût des intrants
c) Une hausse généralisée des prix
19. Tayssir est un programme :
a) D’aide à la création d’entreprise
b) D’aide à la scolarisation en milieu rural
c) D’aide à l’exportation
20. La trésorerie passive contient :
a) Les emprunts obligataires
b) Les titres et valeurs de placement
c) Les crédits d’escompte
21. L’approche genre est :
a) Une approche permettant de dégager le taux d’inflation dans un pays donné
b) Une approche utilisée par les comptables d’entreprises pour calculer les prélèvements sur salaires
c) Une approche qui analyse les relations entre les sexes (hommes et femmes) avec pour objet d’identifier les écarts et les inégalités dans les relations entre eux dans le cadre d’une analyse socio-économique
22. Au Maroc, « Emergence » est :
a) Un programme de protection de l’environnement
b) Une stratégie de soutien social
c) Un plan de développement industriel
23. Le contrat de crédit-bail :
a) Est un contrat de vente à crédit
b) Est un simple contrat de location
c) Est un contrat de location avec la possibilité pour le locataire d’acquérir le bien loué
24. Une modification des statuts d’une société anonyme doit être faite :
a) En assemblée générale ordinaire
b) En assemblée générale extraordinaire
c) Par le conseil d’administration
25. La croissance économique est mesurée par :
a) Le taux de croissance du PIB en dirhams
b) Le taux de croissance du PIB en volume
c) Le taux de croissance de la production industrielle
26. Les OPCVM (organismes de placement collectif en valeurs mobilières) sont :
a) Des sociétés d’investissement
b) Des fonds communs de placement (FCP)
c) Des sociétés d’investissement à capital variable (SICAV) et des fonds communs de placement
27. Quelles sont les ressources gérées par l’Etat pour le compte des collectivités territoriales :
a) T.V.A, fonds de concours
b) Taxe professionnelle, taxe d’habitation et taxe sur les services communaux
c) Part dans le produit T.V.A, IS et IR
28. Quelles sont les ressources que l’Etat transfère aux collectivités territoriales :
a) Taxe professionnelle, Taxe d’habitation
b) TVA + part IS, IR, fonds de concours
c) Taxe sur les services communaux
29. L’opération de recensement de la population est :
a) Une enquête de satisfaction
b) Une enquête exhaustive
c) Une enquête par sondage
30. Le résultat fiscal est :
a) Le résultat comptable
b) Le résultat comptable minoré des réintégrations fiscales et majoré des déductions fiscales
c) Le résultat comptable majoré des réintégrations fiscales et minoré des déductions fiscales
31. Dans quelle rubrique comptable sont inscrites les pertes sur créances irrécouvrables :
a) Les charges d’exploitation
b) Les charges financières
c) Les charges non courantes
32. Rôle des marchés financiers :
a) Les marchés financiers permettent la commercialisation des matières premières
b) Les marchés financiers sont l’une des sources de financement de l’économie, ils permettent aux agents économiques de se procurer des fonds pour financer leurs investissements
c) Les marchés financiers permettent aux entreprises de commercialiser leur production
33. La contribution des entreprises au Fonds de cohésion sociale sur les bénéfices nets au-delà de 100 MDH est de :
a) 1%
b) 1.5%
c) 2%
34. Lequel de ces impôts et taxes n’est pas fiscalement déductible :
a) L’impôt sur les sociétés
b) La taxe d’habitation
c) La taxe sur les services communaux
35. Laquelle de ces taxes n’est pas en vigueur au Maroc :
a) La taxe de licence
b) La taxe à l’essieu
c) La taxe sur les transactions financières
36. Le livre de paie du personnel de l’entreprise est coté, paraphé et visé par :
a) Le tribunal de première instance
b) L’inspecteur du travail
c) L’inspecteur de la Caisse Nationale de Sécurité Sociale (CNSS)
37. En droit fiscal, les documents comptables doivent-ils être conservés par le contribuable pendant :
a) 15 ans
b) 10 ans
c) 5 ans
38. Dans une économie d’endettement, les agents économiques se financent principalement par :
a) Autofinancement
b) Emission d’actions
c) Recours au crédit bancaire
39. Le chèque bancaire est un moyen de paiement :
a) A vue
b) A terme
c) Aucun des deux
40. La TVA est un impôt sur :
a) Le capital
b) La dépense
c) Le revenu`
  },
  {
    id: 'justice-ingenieurs-etat-developpement-informatique-2012', s: 'justice', l: ['fr'], org: ['وزارة العدل والحريات', 'Ministère de la Justice et des Libertés'], date: '2012-12-23', dur: 4, coef: 4,
    t: ['مهندسو الدولة من الدرجة الأولى', 'Ingénieurs d’État de 1er grade'], sp: ['التنمية المعلوماتية', 'Développement informatique'],
    body: R`
@ar
المادة الثانية: اختبار يتعلق بالتخصص أو التخصصات المطلوبة أو بالمهام أو بالوظائف المطلوب شغلها.
@fr
Option : Développement Informatique
# 1. Répondre de façon précise aux questions suivantes : (7 pts)
1.1. Procédures stockées ?
1.2. C# supporte t’il l’héritage multiple ?
1.3. A quoi sert un ViewState en Framework .NET ?
1.4. Les différentes méthodes possibles pour stocker de l’information entre deux états lors d’une navigation sur un Site Internet pour les pages ASP.NET.
1.5. De quelle classe sont dérivés tous les objets en Framework .NET ?
1.6. C’est quoi un Web Service Framework .NET ? il a quelle extension ?
1.7. Quelles sont les instructions de gestion des erreurs en Framework .NET ?
1.8. Comment trier un array dans le sens décroissant en 2 instructions ?
1.9. Quelle est la syntaxe qui permet de saisir toutes les exceptions possibles ?
1.10. Quelle est la différence entre une classe abstraite et une interface ?
1.11. Comment débugger une application ASP.NET ?
1.12. Quels sont les trois types de test que vous devriez tester dans vos tests unitaires ?
1.13. Quel est le rôle de la classe DataReader dans ADO.NET ?
1.14. Quel est le caractère de remplacement (wild card) en SQL ?
# 2. Dans un contexte de modélisation avec UML, expliquez les concepts suivants : (4 pts)
2.1. Diagramme de cas d’utilisation
2.2. Diagramme de Classe
2.3. Diagramme de séquence
2.4. Diagramme d’activité
# 3. Problème : (4 pts)
Une société de vente de voiture possède un ensemble de clients (IdClient, Nom, Prénom) dans différentes villes (IdVille, Nom), chaque client a un ensemble de commandes (IdCommande, Numéro, Date Commande) avec un groupe d’articles (IdArticle, Référence, PrixTTC).
3.1. Elaborer le diagramme de classe.
3.2. Ecrivez les ordres SQL pour répondre aux questions suivantes :
- Affichez le nom et la ville de tous les clients dont le nom comporte la lettre ‘F’.
- Affichez la liste triée par ordre alphabétique des clients dans la ville de ‘Rabat’ ayant réalisé des commandes dont le montant est supérieur à 5000 DH.
- Affichez pour chaque client le nombre des commandes entre les années 2010 et 2012.
3.3. Ecrivez en utilisant ‘Linq To SQL’ en langage C# la requête suivante :
- Affichez les articles dont le prix est supérieur à 500 Dh.
- Afficher nombre des clients par ville.
# 4. Application MVC Dot Net (Modèle Vue Contrôleur) : (5 pts)
1.1. Elaborer le schéma de Cycle de fonctionnement d’une application MVC Dot Net.
1.2. Donner une explication à ce code :
~~~
routes.MapRoute(
    "Default", // Route name
    "{controller}/{action}/{id}", // URL with parameters
    new { controller = "Home", action = "Index", id = UrlParameter.Optional } // Parameter defaults
);
~~~
1.3. Définir les notions suivantes :
- Fichier .edmx
- ActionResult
- ViewModel
- ViewData
1.4. Donner deux avantages du modèle MVC en développement`
  },
  {
    id: 'justice-redacteurs-judiciaires-developpement-2010', s: 'justice', l: ['fr'], org: JUS, date: '2010-07-11', dur: 3, coef: 4,
    t: ['محررون قضائيون من الدرجة الثالثة (السلم 9)', 'Rédacteurs judiciaires de 3e grade (échelle 9)'], sp: ['تنمية المعلوميات وأنظمة الإعلام', 'Développement informatique'],
    body: R`
@ar
المادة 2: اختبار في مجال التخصص التقني المطلوب (تنمية المعلوميات - أنظمة الإعلام). المباراة خاصة بالحاصلين على شهادة تقني متخصص.
@fr
# Partie I
1. Quelles sont les étapes d’un cycle de vie d’un logiciel ?
2. Définir l’architecture 3 tiers
3. Définir et expliquer à quoi servent les concepts suivants :
- Un Trigger
- Une contrainte d’intégrité
# Partie II
Soit les tables suivantes :
« Candidats » composé des champs suivants :
- Matricule : Numéro d’immatriculation du candidat (clé primaire)
- Nom : nom du candidat
- DateNaissance : date de naissance du candidat
- DateDiplome : date d’obtention du Diplôme
- Code_ecole : code de l’école qui a délivré le diplôme (clé étrangère)
« Ecole » composé des champs suivants :
- Code_ecole : code école (clé primaire)
- Lib_ecole : intitulé de l’école
Ecrire en langage SQL les requêtes permettant de :
1. Insérer dans la table « candidats » un nouveau candidat ayant le matricule 1200, nommé « Zakaria », né le 23 Juillet 1980, et qui a obtenu son diplôme le 11 Juillet 2001 délivré par l’école ayant le code 02.
2. Avoir la liste des candidats triée par Ecole.
3. Avoir la liste des candidats lauréats de l’école : « ISTA-CASA »
4. Mettre à jour la date de naissance du candidat ayant le matricule 1200 par la date = 23 Juillet 1978
5. Calculer l’âge moyen des candidats.
# Partie III
La société FACT est spécialisée dans le recyclage des toners d’imprimantes. Pour gérer une partie de leur métier le directeur accède à la base de données dont le schéma est le suivant :
~~~
CARTOUCHE (RefCartouche, DescCartouche, PrixCartoucheNeuve)
IMPRIMANTE (RefImprimante, DescImprimante, #CodeType)
TYPE (CodeType, LibelleType)
COMPATIBILITE (#RefImprimante, #RefCartouche)
~~~
- Un attribut (ou un ensemble d’attributs) souligné est une clé primaire. Un attribut précédé par # est une clé étrangère.
- La table CARTOUCHE renseigne sur tous les modèles de cartouches vendues par la société FACT.
- La table IMPRIMANTE renseigne sur tous les modèles d’imprimantes existantes. La table TYPE contient trois lignes (Imprimante Matricielle, Imprimante Laser, Imprimante à Jet d’encre).
- La table COMPATIBILITE permet de connaître toute imprimante acceptant un modèle de cartouche, et réciproquement, toutes les cartouches compatibles avec un modèle d’imprimante.
! في الورقة الأصلية سطر تحت (CodeType, LibelleType) وتحت (#RefImprimante, #RefCartouche).||Sur la feuille d’origine, (CodeType, LibelleType) et (#RefImprimante, #RefCartouche) sont soulignés.
1. Présenter le schéma du modèle conceptuel des données (MCD) du modèle logique indiqué ci-dessus.
2. Quelle est la définition, le rôle d’une clé étrangère
3. Exprimer la requête pour créer la table CARTOUCHE
4. Exprimer en langage SQL la requête permettant d’obtenir le Nombre et prix de vente moyen des cartouches compatibles avec les imprimantes à jet d’encre.
# Partie IV
Ecrire un algorithme qui lit deux nombres et écrit la somme s’ils sont tous les deux positifs et le produit s’ils sont tous les deux négatifs`
  },
  {
    id: 'justice-redacteurs-judiciaires-reseaux-maintenance-2010', s: 'justice', l: ['fr'], org: JUS, date: '2010-07-11', dur: 3, coef: 4,
    t: ['محررون قضائيون من الدرجة الثالثة (السلم 9)', 'Rédacteurs judiciaires de 3e grade (échelle 9)'], sp: ['الشبكات وصيانة الأنظمة المعلوماتية', 'Réseaux et maintenance informatique'],
    body: R`
@ar
المادة 2: اختبار في مجال التخصص التقني المطلوب (الشبكات - صيانة الأنظمة المعلوماتية). المباراة خاصة بالحاصلين على شهادة تقني متخصص.
@fr
Répondre aux questions de l’un des modules suivants selon votre choix :
# Module I : Option réseaux informatique
1. Un hub permet-il de filtrer des paquets dynamiquement ?
2. Un routeur agit au niveau 4 du modèle OSI. Vrai ou faux ?
3. Que signifient les points suivants d’Ethernet ?
a) accès avec écoute préalable en compétition (CSMA)
b) détection de collisions (CD)
4. Est-ce que le protocole IP permet une transmission des données par messages, datagrammes ou paquets ?
5. Que désigne précisément l’adresse IP 255.255.255.255 ? A quoi sert l’adresse IP 0.0.0.0 ? Et l’adresse 127.0.0.1 ?
6. Certains équipements actifs sont décrits comme des "switch de niveau 3". Quelles notions recouvre ce terme ?
7. Voici un exemple d’adresse Ethernet (MAC) : 08:00:20:18:ba:40 : Deux machines peuvent-elles posséder la même adresse ethernet ? Pourquoi ?
8. Sur l’internet, deux machines à deux endroits différents peuvent elles posséder la même adresse IPv4 ?, si oui, à quelle condition ? Dans le même réseau IPv4, deux machines différentes peuvent elles posséder la même adresse IPv4 à deux moments différents ? Citer un contexte d’utilisation.
9. Quelle est la différence de fonctionnement d’une carte ethernet en mode «Ethernet half duplex» et en mode «Ethernet full duplex» ?
10. Quelle est la distance maximum théorique qui peut séparer deux stations dans un réseau Ethernet 100 base T partagé ?
11. L’adressage IPV4 a été créé dans sa version de base en distinguant trois classes d’adresses associées à trois classes de réseaux notés A, B et C.
a) Comment est notée l’adresse d’un hôte et l’adresse d’un réseau dans chaque classe ?
b) Comment un ordinateur hôte ou un routeur reconnaissent-il qu’une adresse de destination appartient à l’une des classes ?
c) Quelle est la proportion relative du nombre d’adresses IPV4 affectées aux différentes classes A, B, C ?
d) Quelle est l’opération effectuée sur une adresse de station pour déterminer son adresse de réseau ?
e) Comment l’adresse d’un hôte destinataire est elle utilisée pour le routage ?
f) Quelles sont les valeurs de n1 et n2 pour les adresses suivantes : 17.234.16.45/n1, 207.12.231.23/n2. On rappelle que dans cette notation n est la longueur du préfixe définissant le réseau d’appartenance ou le nombre de bits en fort poids du masque.
12. Dans le mode NAT statique l’adresse IPV4 source privée est traduite en une adresse IPV4 source publique qui est toujours la même. La correspondance dans ce cas est bijective (biunivoque) : Quelle utilisation peut-on faire d’un tel mode de traduction d’adresses IP ? Quels sont les inconvénients ?
13. Dans le mode NAT dynamique, la traduction d’une adresse source IPV4 privée est effectuée vers une adresse source IPV4 publique qui est prise dans un bloc d’adresses publiques disponibles. Quel avantage nouveau obtient-on d’un tel mode de traduction d’adresses IP ?
14. Le troisième mode est connu sous différents noms (mode NAT avec surcharge NAT ‘overloading’ encore appelé NAT with PAT ‘Port Address Translation’). Quels en sont les avantages et les inconvénients ?
15. A quoi sert chacune des commandes suivantes : ipconfig, nslookup, ping, tracert ?
# Module II : Option maintenance
1. Peut-On partager un lecteur CD-ROM ? :
a) Non
b) Oui
2. A la mise sous tension, l’ordinateur ne démarre pas, le témoin "power" (indiquant que la mise sous tension est effective) est allumé. Celui du disque dur l’est aussi d’une manière continue. Quelles pourraient en être les raisons ?
3. Vous venez d’installer un nouveau disque dur et vous lisez sur le moniteur le message suivant : "Système d’exploitation absent". Pourquoi ? (Envisagez plusieurs scenarii)
4. TCP / IP veut dire
a) Transfuge Protocol International / Internet Partition
b) Transmission Control Protocol / Internet Protocol
c) Transfert Control Protocol / Internet Protocol
d) Transport Control Protocol / Internet Protocol
5. A quoi sert ARP ?
a) à trouver l’adresse MAC d’un ordinateur dont on connaît l’adresse IP
b) à trouver l’adresse IP d’un ordinateur dont on connaît l’adresse MAC
6. L’adresse IP : 129.1036.24.23 est une adresse valide ?
a) Oui
b) Non
7. Parmi ces trois adresses IP, quelle est celle de classe B ?
a) 15.236.25.125
b) 196.23.250.10
c) 132.10.251.20
8. L’adresse Physique de la carte réseau est codée sur :
a) Un octet
b) Quatre Octets
c) Six Octets
9. Pour connecter deux ordinateurs, j’ai besoin d’un câble :
a) RJ45 direct
b) RJ45 croisé
10. Un serveur DHCP est un ordinateur qui affecte des adresses automatiquement à d’autres ordinateurs de réseaux
a) Non
b) Oui
11. On est devant une machine qu’on souhaite acheter.
a) Comment on peut savoir la fréquence du processeur.
b) Comment on peut savoir la taille de la mémoire vive.
c) Comment on peut savoir la taille du disque dur.
d) Comment on peut savoir la taille de l’écran.
12. Décrire les étapes pour installer Windows XP.
13. Pour installer un serveur de réseau local, vous êtes amené(e) à choisir une carte Ultra-Wide SCSI enfichable sur port PCI et permettant la connexion de quinze périphériques. Le serveur doit être équipé des périphériques suivants :
- Deux disques durs Ultra Wide SCSI de 200 Go chacun,
- Deux lecteurs de CD-ROM 12x SCSI internes,
- Un lecteur de CD-ROM 12x externe SCSI,
- Une unité de sauvegarde Ioméga JAZ 1 Go externe SCSI.
Rappel : « Par défaut, la carte adaptateur est configurée comme ayant la priorité la plus élevée qui est 7. L’ordre des priorités est décroissante respectivement de 6 à 0 et de 15 à 8. L’ordre de chaînage des périphériques ne joue aucun rôle dans l’attribution des priorités ».
a) Un des deux disques durs SCSI doit être le disque de démarrage. Quel numéro d’ID doit-on lui affecter ?
b) Proposer une affectation des numéros d’ID aux différents périphériques chaînés à l’adaptateur.
c) Sachant que tous les périphériques sont des périphériques 16 bits, quels sont les types de câbles nécessaires pour la connexion des périphériques et combien en faut-il
d) Présenter de manière schématique le chaînage des différents périphériques en mettant en évidence la position des terminaisons.`
  },
  {
    id: 'environnement-administrateurs-2e-grade-2012', s: 'public', org: ['وزارة الطاقة والمعادن والماء والبيئة (قطاع البيئة)', 'Ministère de l’Énergie, des Mines, de l’Eau et de l’Environnement (Environnement)'], date: '2012-10-20', dur: 3, coef: [2, 3],
    t: ['متصرفون من الدرجة الثانية', 'Administrateurs de 2e grade'], sp: ['الاختبار العام والاختبار الخاص', 'Épreuve générale et épreuve spéciale'],
    body: R`
@ar
# الاختبار الكتابي العام (3 ساعات، المعامل 2)
اكتب في أحد الموضوعين التاليين (لغة التحرير اختيارية):
1. يدعو الدستور الجديد السلطات العمومية إلى العمل على تعبئة كل الوسائل المتاحة لتيسير أسباب استفادة المواطنين، على قدم المساواة، من الحق في العيش في بيئة سليمة. انطلاقا من معرفتكم، كيف يمكن التوفيق بين التنمية الاقتصادية والرقي الاجتماعي مع ضمان بيئة سليمة للمواطنين؟
2. تعتبر التربية والإعلام والتحسيس من الركائز الأساسية للسياسة البيئية. انطلاقا من معرفتكم، كيف يمكن تسخير التربية والإعلام والتحسيس من أجل ترسيخ سلوكات بيئية مسؤولة جديدة لدى المواطنين وكذا جميع الفاعلين العموميين والخواص والمجتمع المدني؟
# الاختبار الكتابي الخاص (3 ساعات، المعامل 3)
اكتب في أحد الموضوعين التاليين (لغة التحرير اختيارية):
## الموضوع رقم 1
في إطار ترسيخ وتعزيز سياسة القرب في تدبير الشأن المحلي، أعطيت صلاحيات مهمة للفاعلين المحليين في العديد من المجالات بما فيها ميدان البيئة.
1. اذكر أهم الفاعلين المحليين في مجال التدبير البيئي والمحافظة على الثروات الطبيعية مع إبراز دور ومسؤولية كل واحد منهم؟
2. جسد هذا الدور وهذه المسؤولية من خلال تقديم أمثلة تتطرق إلى تدبير ميادين بيئية معينة؟
3. ما هو تقييمكم لواقع التدبير البيئي على المستوى المحلي؟
4. في حالة وجود إكراهات أو عوائق تحول دون تحقيق تدبير بيئي محلي ناجع، ما هي الإجراءات المقترحة لتحسين هذا التدبير والرفع من جودته؟
## الموضوع رقم 2
عرف المغرب في العقود الأخيرة نموا ديموغرافيا وتطورا سوسيواقتصاديا مهما مما أدى إلى بروز اختلالات بيئية وتفاقم الضغوطات على الموارد الطبيعية.
1. اذكر أهم المشاكل البيئية المطروحة مع إبراز الأسباب التي أدت إلى ظهورها؟
2. ما هي أهم الانعكاسات الصحية والبيئية والسوسيواقتصادية لهذه المشاكل مع الاستدلال ببعض الأمثلة؟
3. ما هي الإجراءات المتخذة من طرف السلطات العمومية للحد من هذه المشاكل والانعكاسات المترتبة عنها؟
4. ما هو تقييمكم لنجاعة الإجراءات المتخذة وما هي اقتراحاتكم لتعزيزها؟
@fr
# Épreuve écrite générale (3 heures, coefficient 2)
1. La nouvelle constitution appelle les pouvoirs publics à œuvrer à la mobilisation de tous les moyens à disposition pour faciliter l’égal accès des citoyens aux conditions leur permettant de jouir du droit à un environnement sain. Partant de vos connaissances, comment peut-on concilier entre le développement économique et le progrès social tout en garantissant un environnement sain aux citoyens ?
2. L’éducation, l’information et la sensibilisation constituent un pilier fondamental de la politique environnementale. Partant de vos connaissances, comment l’éducation, l’information et la sensibilisation peuvent être déployées pour ancrer de nouveaux comportements écologiquement responsables des citoyens ainsi que de l’ensemble des acteurs publics, privés et associatifs ?
# Épreuve écrite spéciale (3 heures, coefficient 3)
## Sujet n° 1
Dans le cadre de la consolidation et du renforcement de la politique de proximité dans la gestion des affaires locales, d’importantes prérogatives ont été attribuées aux acteurs locaux dans plusieurs domaines en l’occurrence le domaine de l’environnement.
1. Citer les principaux acteurs locaux de la gestion de l’environnement et de la préservation des ressources naturelles, tout en précisant leur rôle et responsabilité respectifs ?
2. Illustrer ce rôle et cette responsabilité en s’appuyant sur des exemples traitant la gestion de quelques domaines environnementaux ?
3. Quelle est votre appréciation de la réalité de la gestion de l’environnement au niveau local ?
4. En cas de contraintes ou d’obstacles entravant l’efficacité de la gestion de l’environnement local, quelles sont les mesures proposées pour en améliorer la performance ?
## Sujet n° 2
Le Maroc a connu ces dernières décennies un accroissement démographique ainsi qu’un développement socio-économique important qui ont induit l’émergence de problèmes environnementaux et la recrudescence des pressions sur les ressources naturelles.
1. Citer les principaux problèmes environnementaux, en précisant les causes qui ont conduit à leur émergence ?
2. Quels sont les principaux impacts sanitaires, environnementaux et socio-économiques de ces problèmes, en s’appuyant sur quelques exemples ?
3. Quelles sont les mesures entreprises par les pouvoirs publics pour atténuer ces problèmes et leurs impacts ?
4. Quelle est votre appréciation du degré d’efficacité des mesures entreprises et que proposez-vous pour les renforcer ?`
  },
  {
    id: 'agriculture-ingenieurs-etat-informatique-2012', s: 'public', org: ['وزارة الفلاحة والصيد البحري', 'Ministère de l’Agriculture et de la Pêche maritime'], date: '2012-11-24', dur: 3, coef: 4,
    t: ['مهندسو الدولة', 'Ingénieurs d’État'], sp: IT,
    body: R`
@fr
# Problématique : gestion des rendements des parcelles d’une exploitation agricole
Un agriculteur désire connaître les productions réalisées sur ses parcelles culturales. Une parcelle peut comporter plusieurs productions dans la même année civile.
Pour chaque parcelle, on veut connaître quelles productions ont été réalisées et à quelles dates. On désire également connaître le rendement de chaque production par parcelle, ainsi que les apports en N, P, K pour une période donnée.
Enfin, on doit pouvoir disposer de la quantité et du nom de l’engrais qui a été épandu sur chaque parcelle (à une date donnée).
L’agriculteur vous fournit les informations suivantes :
- Le nom de la parcelle et sa superficie
- Les coordonnées géographiques de la parcelle
- Le nom de la culture
- Les dates début et fin de production
- La quantité produite et l’unité dans laquelle elle est exprimée
- Le nom de l’engrais
- La proportion de N, de P et de K dans l’engrais
- La quantité d’engrais épandue à une date donnée sur une parcelle donnée et l’unité dans laquelle elle est exprimée.
# Travail demandé
1. Etablir le dictionnaire des données
2. Établir le modèle conceptuel des données correspondant puis le modèle logique associé.
3. Ecrire les instructions SQL permettant la création des tables et des relations entre les tables.
4. Rédiger un programme en PL/SQL (trigger) permettant la vérification des chevauchements des périodes de culture au sein de la même parcelle.
# Quelques définitions
- Parcelle : Une parcelle est généralement une superficie de terrain ayant une unité de propriété. Une parcelle peut être dans ce cas la propriété d’une personne privée ou publique, seule ou en groupe. En agriculture, elle désigne alors la division agricole (champ, pré, vignoble, verger, etc.) exploitée par la même personne ou le même groupe de personnes.
- Coordonnées géographiques : Par coordonnées géographiques (ou encore « repères géographiques ») d’un lieu, on entend la latitude, la longitude et l’altitude.
- Rendement : En agriculture, on appelle habituellement rendement la quantité de produit récolté (production) sur une surface cultivée donnée (superficie).
- Engrais : Les engrais sont des substances, le plus souvent des mélanges d’éléments minéraux, destinées à apporter aux plantes des compléments d’éléments nutritifs, de façon à améliorer leur croissance, et à augmenter le rendement et la qualité des cultures.
- Epandage : L’épandage est une technique agricole consistant à répandre divers produits sur des zones cultivées.
- N : Azote, P : Phosphore, K : Potassium`
  },
  {
    id: 'interieur-ingenieurs-etat-informatique-2012', s: 'interior', org: ['وزارة الداخلية', 'Ministère de l’Intérieur'], date: '2012-11-16', dur: 4, coef: 4,
    t: ['مهندسو الدولة من الدرجة الأولى', 'Ingénieurs d’État de 1er grade'], sp: IT,
    body: R`
@fr
Documents non autorisés.
# Exercice 1 (Note sur 20)
1. Quelles sont les différents types de technologies Ethernet ? Quelles sont les « IEEE » associées ?
2. Quelle est la longueur maximale pour un câble Catégorie 5 100BaseTX ?
3. Citer au minimum 3 protocoles de routage.
4. Citer au minimum 3 types de trafic utilisés en environnement multimédia.
5. Vous êtes l’administrateur réseau d’une entreprise dont l’effectif est de 160 personnes réparties à parts égales sur 4 divisions et 4 niveaux (étages). Chaque division est autonome et aucune communication « Logique » inter-division n’est autorisée. Cependant ces divisions partagent des ressources communes (Serveurs de fichiers, serveurs d’application,...etc).
a) Dessiner l’architecture réseau local « optimale et hautement disponible » de cette entreprise en faisant apparaitre sur le schéma les équipements de concentration
b) Quelle est la classe d’adressage IPV4 la plus adaptée à vos besoins ?
c) Quelles sont les autres classes d’adressage connues en IPV4 ?
d) Quelles sont les adresses privées IPV4 de chaque classe ?
On suppose que l’adressage IP du réseau de l’entreprise est 10.10.10.0 et le masque est 255.255.255.0.
a) Combien de sous-réseau de 40 machines peut-on avoir dans ce réseau ? citez-les ?
b) Combien de machines peut-on avoir dans chaque sous-réseau ?
c) Quelle est l’adresse de diffusion pour chaque sous-réseau ?
d) Y-a-t-il d’autres méthodes de segmentation d’un réseau local autre que segmentation par sous-réseau ? si oui, lesquelles ?
e) Tous les utilisateurs de l’entreprise devront accéder à internet alors ils disposent des adresses privés non routable. Y a-t-il un protocole dédié pour ce genre de problème ? lequel ? décrivez-le.
# Exercice 2 (Note sur 20)
1. Citer au moins 3 types d’attaque virale les plus connues dans le monde. (nom de virus, objectif de l’attaque).
2. Citer au minimum 2 techniques les plus usuelles de piratage informatique.
3. Citer 3 mesures techniques pour sécuriser un poste de travail de type PC (Accès au poste et accès aux données).
4. Citer 3 mesures organisationnelles (Ou de comportement) pour sécuriser l’accès au poste de travail de type PC.
5. Citer au moins 3 algorithmes de cryptages. Quel est à votre avis le plus fiable et pourquoi ?
6. Donner la définition des terminologies suivantes :
a) Virus
b) Malware
c) Trojan
d) Man in the middle
e) Phishing
f) PKI
g) Firewall
h) IDS
i) Social engineering
j) Byod
k) Cloud
7. Dessiner le schéma d’architecture d’interconnexion d’un réseau d’entreprise au réseau internet.
# Exercice 3 (Note sur 20)
1. Que doit prendre en considération un administrateur système lorsqu’il attribue une adresse IP à un serveur réseau ?
a) Les adresses doivent être attribuées de manière dynamique aux serveurs à travers un DHCP
b) Les serveurs qui changent d’adresses IP de façon régulière ont un effet limité sur un réseau
c) Les adresses IP doivent être attribuées de façon statique aux serveurs par l’administrateur système
2. La résolution du nom de domaine se fait grâce à :
a) SMTP
b) HTTP
c) DHCP
d) DNS
3. Qu’est-ce qu’une API ?
a) Un point de jonction entre un logiciel et l’extérieur de celui-ci
b) Le couple formé d’une interface définissant la structure objet nécessaire à la réalisation d’un travail et de son implémentation
c) Une infrastructure logicielle qui facilite la conception des applications par l’utilisation de bibliothèques de classes ou de générateurs de programmes
4. Quel port du protocole TCP/IP l’HTTPS écoute par défaut ?
a) 137 et 138
b) 433
c) 1433
d) 8080
5. Lequel des protocoles suivants n’est pas un protocole de messagerie ?
a) SMTP
b) POP3
c) SFTP
d) IMAP4
6. Quel est le protocole utilisé lors d’une réplication inter-site ?
a) RDP
b) RPC
c) TSE
7. L’instruction suivante en SQL1 : “SELECT nom, Count(*) FROM Agent WHERE age>10 group by age;” permet :
a) Lister le nom de tous les agents de la table agent
b) Avoir le nombre de plus de 10 ans
c) Avoir le nombre par tranche d’âge
d) Ne fonctionne pas
8. Les bases de données DNS sont de type :
a) Réseaux
b) Hiérarchique
c) Relationnelle
d) Orientée objet
9. Dans la commande "p1 || p2" où p1 et p2 sont deux processus, p2 sera exécuté si ...
a) p1 se termine normalement
b) p1 se termine anormalement
c) quel que soit le code de retour de p1
10. Une seule des commandes suivantes est correcte (fichier étant un fichier régulier) :
a) ls < fichier
b) cat | fichier
c) cat < fichier
d) fichier | cat
# Exercice 4 (Note sur 20)
1. Soit a et b deux variables entiers, comment les permuter sans utiliser une 3e variable ?
2. Décrire les différents diagrammes UML.
3. Ecrire l’algorithme de la fonction qui reçoit un vecteur de n valeurs en entrée et le retourne trié.
4. Ecrire un algorithme qui permet de calculer le nombre de sièges attribués à n listes électorales d’une circonscription électorale donnée sur la base du nombre de voix obtenues par chacune de ces listes. Le calcul doit tenir compte des règles de gestion suivantes :
- Le suffrage exprimé est la somme des voix obtenues par chaque liste ;
- Le seuil d’éligibilité constitue 6% du Suffrage Exprimé ;
- Les listes dont les Voix Obtenus sont inférieures au Seuil d’éligibilité sont éliminées ;
- Les Voix Utiles (VU) sont obtenues par la somme des voix obtenus par les listes éligibles ;
- Le Quotient Electorale (QE) est la division du VU par le nombre de sièges ;
- Les Sièges sont répartis sur les listes éligibles par étapes. Par quotient Electoral : Sièges Obtenus par la liste (NSQ) = Partie Entière [Voix Obtenus (Liste) / QE]. Puis par la règle du plus fort reste (Si tous les sièges ne sont pas distribués) : Répartition des sièges restants par ordre décroissant des restes des voix (1 siège par liste).`
  },
  {
    id: 'dgsn-techniciens-specialises-developpement-2011', s: 'security', org: ['المديرية العامة للأمن الوطني', 'Direction générale de la Sûreté nationale (DGSN)'], date: '2011-10-29', dur: 4, coef: 4,
    t: ['تقنيون متخصصون (الدرجة الثالثة)', 'Techniciens spécialisés (3e grade)'], sp: ['التنمية المعلوماتية', 'Développement informatique'],
    body: R`
@fr
Matière : épreuve de spécialité (développement). Recopiez les N° questions et réponses sur votre feuille.
# I - Algorithme
Exercice 1 (1 point) : Ecrire un algorithme qui demande à l’utilisateur un nombre compris entre 1 et 3 jusqu’à ce que la réponse convienne.
Exercice 2 (1 point) : Ecrire un algorithme qui demande un nombre compris entre 10 et 20, jusqu’à ce que la réponse convienne. En cas de réponse supérieure à 20, on fera apparaître un message : « Plus petit ! », et inversement, « Plus grand ! » si le nombre est inférieur à 10.
Exercice 3 (1 point) : Ecrire un algorithme qui demande un nombre de départ, et qui ensuite affiche les dix nombres suivants. Par exemple, si l’utilisateur entre le nombre 17, le programme affichera les nombres de 18 à 27.
Exercice 4 (1 point) : Ecrire un algorithme qui demande un nombre de départ, et qui ensuite écrit la table de multiplication de ce nombre, présentée comme suit (cas où l’utilisateur entre le nombre 7) :
~~~
Table de 7 :
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
...
7 x 10 = 70
~~~
Exercice 5 (1 point) : Ecrire un algorithme qui demande un nombre de départ, et qui calcule la somme des entiers jusqu’à ce nombre. Par exemple, si l’on entre 5, le programme doit calculer : 1 + 2 + 3 + 4 + 5 = 15. NB : on souhaite afficher uniquement le résultat, pas la décomposition du calcul.
Exercice 6 (1 point) : Ecrire un algorithme qui demande l’âge d’un enfant à l’utilisateur. Ensuite, il l’informe de sa catégorie :
- "Poussin" de 6 à 7 ans
- "Pupille" de 8 à 9 ans
- "Minime" de 10 à 11 ans
- "Cadet" après 12 ans
Peut-on concevoir plusieurs algorithmes équivalents menant à ce résultat ?
# II - Algorithme VB (6 points)
Ecrire un sous-programme météo des-plages() qui demande à l’utilisateur la température de l’air (Tair), celle de l’eau (Teau) et la force du vent (entier >= 0), puis en fonction de ces données affiche :
- "baignade interdite" si la force du vent est supérieure à 7 ;
- "baignade déconseillée" si la force du vent est supérieure à 5 et inférieure ou égale à 7 ;
- sinon :
- si Tair>=30 et Teau>=20 : "baignade très agréable" ;
- si Tair>=30 et Teau<15 : "Risque d’hydrocution" ;
- si Tair<10 et Teau>=20 : "Attention à la sortie de l’eau" ;
- si Tair<10 et Teau<10 : "bain du 1er janvier ?".
# III - SQL (8 points)
Soit le modèle relationnel suivant relatif à la gestion des notes annuelles d’une promotion d’étudiants :
~~~
ETUDIANT (N°Etudiant, Nom, Prénom)
MATIERE (CodeMat, LibelléMat, CoeffMat)
EVALUER (N°Etudiant#, CodeMat#, Date_Evaluation, Note)
~~~
Remarques : Les clés primaires sont soulignées et les clés étrangères sont marquées par #
Créer les requêtes SQL suivantes :
1. Quel est le nombre total d’étudiants ?
2. Quelle est, parmi l’ensemble des notes, la note la plus haute et la note la plus basse ?
3. Quelles sont les notes de chaque étudiant dans chacune des matières ?
4. Quelles sont les moyennes par matière ? (On utilisera la requête de la question 3 comme table source)
5. Quelle est la moyenne générale de chaque étudiant ? (On utilisera la requête de la question 3 comme table source)
6. Quelle est la moyenne générale de la promotion ? (On utilisera la requête de la question 5 comme table source)
7. Quels sont les étudiants qui ont une moyenne générale supérieure ou égale à la moyenne générale de la promotion ? (On utilisera la requête de la question 5 comme table source)`
  },
  {
    id: 'conservation-fonciere-techniciens-specialises-reseaux-2012', s: 'enterprise', org: ['الوكالة الوطنية للمحافظة العقارية والمسح العقاري والخرائطية', 'Agence nationale de la Conservation foncière, du Cadastre et de la Cartographie (ANCFCC)'], date: '2012-12-16', dur: 3, coef: 2,
    t: ['تقنيون متخصصون في المعلوميات', 'Techniciens spécialisés en informatique'], sp: ['الشبكات', 'Réseaux'],
    body: R`
@fr
# Sujet (12 points)
D’après les dernières recherches dans le domaine de la sécurité de l’information, l’utilisateur est devenu la principale cause de l’insécurité et il peut être la principale victime s’il ne prend pas les dispositions nécessaires.
Ainsi, veuillez bien détailler les mesures obligatoires que doit prendre en compte tout utilisateur lors de :
- Utilisation des ressources informatiques (poste de travail, imprimante...) ;
- Utilisation de la messagerie électronique ;
- Navigation sur Internet.
# Question 01 (02 points)
Définissez ce qui suit :
- Intranet ;
- Extranet ;
- Internet ;
- Site web dynamique.
# Question 02 (02 points)
Citez les quatre (04) erreurs sur la table de routage ci-dessous :
| Numéro de ligne | Adresse réseau | Masque réseau | Adresse passerelle | Interface |
| 1 | 0.0.0.0 | 0.0.0.0 | 127.0.0.1 | 127.0.0.1 |
| 2 | 200.100.40.1 | 255.255.255.255 | 127.0.0.1 | 127.0.0.1 |
| 3 | 200.100.50.0 | 255.255.255.0 | 200.100.50.1 | 200.100.50.1 |
| 4 | 200.100.50.1 | 255.255.255.255 | 127.0.0.1 | 127.0.0.1 |
| 5 | 200.100.50.255 | 255.255.255.255 | 200.100.50.1 | 200.100.50.1 |
| 6 | 200.100.60.0 | 255.255.255.0 | 200.100.60.1 | 200.100.40.1 |
| 7 | 200.100.70.0 | 255.255.255.0 | 200.100.40.2 | 200.100.40.1 |
| 8 | 200.100.90.32 | 255.255.255.224 | 200.100.40.2 | 200.100.40.1 |
| 9 | 200.100.90.64 | 255.255.255.224 | 200.100.40.2 | 200.100.40.1 |
| 10 | 200.100.90.128 | 255.255.255.0 | 200.100.40.2 | 200.100.40.1 |
| 11 | 201.0.91.0 | 255.255.255.0 | 200.100.50.2 | 200.100.50.1 |
| 12 | 201.0.91.255 | 255.255.255.255 | 200.100.50.2 | 200.100.50.1 |
| 13 | 255.255.255.255 | 255.255.255.255 | 200.100.50.2 | 200.100.50.1 |
# Question 03 (02 points)
Quelle est la différence entre adresse privée et adresse publique ?
Renseignez les plages d’adresses privées pour les classes A, B et C dans le tableau ci-dessous :
| Classes d’adresses | Plages d’adresses privées | Masque réseau |
| A | … | … |
| B | … | … |
| C | … | … |
# Question 04 (02 points)
Renseigner le tableau ci-dessous :
| Nom du service ou protocole | TCP ou UDP | Port |
| Telnet | … | … |
| SMTP | … | … |
| DNS | … | … |
| NTP | … | … |`
  },
  {
    id: 'chu-marrakech-techniciens-maintenance-biomedicale-2011', s: 'health', org: ['المركز الاستشفائي الجامعي محمد السادس بمراكش', 'CHU Mohammed VI de Marrakech'], date: '2011-07-24', dur: 3,
    t: ['تقنيون من الدرجة الثالثة', 'Techniciens de 3e grade'], sp: ['الصيانة البيوطبية أو إلكتروميكانيك الأنظمة الآلية', 'Maintenance biomédicale ou électromécanique des systèmes automatisés'],
    body: R`
@fr
Épreuve de spécialité. Le candidat doit traiter au choix l’une des deux épreuves selon sa spécialité.
# Épreuve 1
Question 1 (6 points) : Quels sont les moyens sécuritaires de radioprotection utilisés pour empêcher la propagation des rayons X dans le cas de :
a) Installation d’une Table de radiologie télécommandée
b) Installation d’un Amplificateur de brillance
Question 2 (4 points) : Principe de fonctionnement d’un respirateur d’anesthésie ?
Question 3 (4 points) : Citez la composition standard des équipements d’une colonne de Coeliochirurgie ?
Question 4 (6 points) :
a) Définir la maintenance
b) Citer et définir les différentes formes de maintenance
c) Définir les 5 niveaux de maintenance
# Épreuve 2
Exercice 1 (4 points) : Dans un amplificateur différentiel les tensions U1 et U2 sont appliquées simultanément aux entrées d’un amplificateur opérationnel.
! الرسم غير منقول: مضخم عملياتي، مدخله السالب موصول بـ 3V عبر R1 وبالمخرج عبر R2، ومدخله الموجب موصول بـ 4V عبر R3 وبالأرض عبر R4، مع R1 = R2 = R3 = R4 = 10k.||Schéma non reproduit : l’entrée – (point B) est reliée à 3 V par R1 et à la sortie Uout par R2 ; l’entrée + (point A) est reliée à 4 V par R3 et à la masse par R4 ; R1 = R2 = R3 = R4 = 10k.
Calculer :
a) Les tensions : Uout, UA et UB
b) La tension UR1 et le courant IR1
c) La tension UR2 et le courant IR2
Exercice 2 (4 points) : Un vérin à double effet porte les caractéristiques suivantes :
- Pression : P = 3 bars
- Piston : diamètre = 40 mm
- Tige : diamètre = 10 mm, longueur = 200 mm
- Vitesse de sortie de la tige : 0.1 m/s
a) Calculer les forces de poussée Fp et de traction Ft de ce vérin ;
b) Calculer la masse maximale m que peut tirer ce vérin
c) Le temps t nécessaire pour pousser une charge
Exercice 3 (4 points) : Expliquez du point de vue technique les notions : perçage, filetage, taraudage, alésage et engrenage et spécifier, où est le cas, les outils nécessaires.
Exercice 4 (4 points) : Pour le montage redresseur à thyristor commandé par transistor unijonction présenté ci-dessous :
! رسم هذا التركيب غير منقول هنا.||Le schéma de ce montage n’est pas reproduit ici.
a) Nommer les éléments du montage ;
b) Expliquer le fonctionnement du circuit ;
c) Tracer le signal à la sortie de UJT ;
d) Par quel composant peut-on remplacer l’UJT ?
Exercice 5 (4 points) :
b) Citer et définir les différentes formes de maintenance
c) Définir les 5 niveaux de maintenance`
  },
  {
    id: 'ensa-administration-dissertation-2016', s: 'public', org: ['المدرسة الوطنية العليا للإدارة', 'École nationale supérieure de l’administration (ENSA)'], date: '2016-11-26', dur: 4, coef: 3,
    t: ['ولوج سلك التكوين الأساسي', 'Accès au cycle de formation initiale'], sp: ['الاختبار الأول: تحليل موضوع عام', 'Épreuve 1 : dissertation sur un sujet d’ordre général'],
    body: R`
@ar
يتطلب الرفع من وتيرة التنمية الاقتصادية والاجتماعية والبيئية إدارة حديثة.
حلل هذه الإشكالية مبرزا حق المواطنين والمقاولات في الاستفادة من خدمة عمومية ذات جودة. وإلى أي مدى يمكن للتكنولوجيات الحديثة أن تساهم في ذلك؟
تذكير هام: يمكن للمترشح، حسب اختياره، أن يحرر هذا الاختبار باللغة العربية أو الفرنسية، علما أنه يتعين تحرير الاختبار الثاني بلغة مخالفة.
@fr
L’accélération du développement économique, social et environnemental exige une administration moderne.
Analysez cette problématique en mettant en avant le droit des citoyens et des entreprises d’accéder à un service public de qualité. Dans quelle mesure les nouvelles technologies peuvent-elles y contribuer ?
Rappel important : Les candidats peuvent rédiger cette épreuve en langue arabe ou en langue française (selon leur choix), sachant que la deuxième épreuve doit être rédigée en langue différente.`
  },
  {
    id: 'crmef-primaire-savoirs-pedagogiques-2012', s: 'edu', org: EDU, date: '2012-07', dur: 4, coef: 2,
    t: ['أساتذة التعليم الأولي والابتدائي (المراكز الجهوية لمهن التربية والتكوين)', 'Enseignants du préscolaire et du primaire (CRMEF)'], sp: ['الإنسانيات والمعارف والمهارات التربوية', 'Humanités et savoirs pédagogiques'],
    body: R`
@ar
أنجز(ي) الوضعيتين الآتيتين معا:
# الوضعية الأولى (10 ن)
> أليس بإمكاننا القول إن كل طفل يلعب فهو يتصرف كشاعر؟ بمعنى أنه يخلق عالما خاصا به أو بالأصح فإنه ينقل أشياء العالم الذي يعيش فيه إلى نسق جديد من إبداعه يوافق ذاته. وسيكون بالتالي ظلما أن نصف الطفل بأنه لا يأخذ الأشياء بجدية. إن العكس هو الصحيح، فهو يولي اللعب أهمية قصوى حيث يستخدم كمية وافرة من المؤثرات. إن نقيض اللعب بهذا المعنى ليس الجدية بل الواقع... فالطفل يميز جيدا عالم لعبه عن الواقع (فهو) حيث يبحث وبسرور على نقطة ارتكاز لكل الأشياء والوضعيات التي يتخيلها من خلال الأشياء الملموسة والمحسوسة النابعة من الواقع. لا شيء آخر غير هذا الارتكاز يميز لعب الطفل عن "حلم اليقظة"... كثيرة هي الأشياء، إن كانت واقعية، لا تثير المتعة التي يمكن على العكس أن تحققها من خلال اللعب الإيهامي.
1. وضح(ي) التقارب الذي أقامه "فرويد"، في هذا النص، بين هذه التصرفات الثلاثة: (5 ن)
- الإبداع الأدبي والشعري؛
- لعب الطفل؛
- حلم اليقظة.
2. انطلاقا من تجربتك وقراءاتك الشخصية، بين(ي) كيف يمكن للعب أن يسهم في إنماء شخصية الطفل. (5 ن)
# الوضعية الثانية (10 ن)
أثناء حلقة نقاش تربوية بين مجموعة من الأساتذة الممارسين بالتعليم الأولي والابتدائي، أثيرت قضية الحافزية نحو التعلم وعلاقتها بنزعة الطفل في هذه المرحلة التعليمية نحو اللعب. فهناك فريق من المشاركين في حلقة النقاش ذهب في اتجاه أن الميل نحو اللعب يؤثر سلبا على الحافزية نحو التعلم، بينما ذهب فريق آخر في الاتجاه المعاكس أي أن اللعب يعتبر ضروريا لتحفيز الطفل نحو التعلم.
اقرأ هذه الوضعية ثم أنجز(ي) ما يأتي:
- حدد(ي) المشكلة التربوية المطروحة في هذه الوضعية ووضح المفاهيم الرئيسة فيها (الطفل، الدافعية للتعلم، اللعب)؛ (5 ن)
- اقترح(ي) حلولا تربوية تراها كفيلة بتدبير المشكلة التي استخلصتها من الوضعية أعلاه، مع إبداء وجهة نظرك بصددها. (5 ن)
ملحوظة: يمكن للمترشح أن يكتب باللغة العربية أو الفرنسية.
@fr
Traitez les deux situations suivantes :
# Situation 1 (10 pts)
> Peut-être sommes-nous en droit de dire que tout enfant qui joue se comporte en poète, en tant qu’il se crée un monde à lui, ou, plus exactement, qu’il transpose les choses du monde où il vit dans un ordre nouveau à sa convenance. Il serait alors injuste de dire qu’il ne prend pas ce monde au sérieux ; tout au contraire, il prend très au sérieux son jeu, il y emploie de grandes quantités d’affects. Le contraire du jeu n’est pas le sérieux, mais la réalité... L’enfant distingue fort bien de la réalité le monde de ses jeux, il cherche volontiers un point d’appui aux objets et aux situations qu’il imagine dans les choses palpables et visibles du monde réel. Rien d’autre que cet appui ne différencie le jeu de l’enfant du « rêve éveillé » ... Bien des choses qui, si elles étaient réelles, ne sauraient provoquer de plaisir, y parviennent cependant dans le jeu de la fantaisie.
S. Freud, la création littéraire et le rêve éveillé
1. Développez le rapprochement que fait Freud entre ces trois conduites : (5 pts)
- La création littéraire ou poétique
- Le jeu de l’enfant
- Le « rêve éveillé »
2. En vous appuyant sur votre culture personnelle, montrez comment le jeu peut contribuer au développement de la personnalité de l’enfant. (5 pts)
# Situation 2 (10 pts)
Au cours d’une discussion pédagogique entre un groupe d’enseignants du primaire, a été soulevée la question de la motivation pour l’apprentissage et son rapport avec le penchant de l’enfant envers le jeu. Certains enseignants soutiennent que le penchant vers le jeu influence négativement la motivation pour l’apprentissage. Alors que d’autres estiment que le jeu constitue un facteur essentiel dans la motivation de l’enfant.
1. Identifiez le cas soulevé dans ce texte, en définissant ces trois concepts clés : l’enfant, la motivation, le jeu ; (5 pts)
2. Quel est votre point de vue personnel à ce sujet et que proposeriez-vous pour mettre pédagogiquement en pratique votre point de vue ? (5 pts)`
  },
  {
    id: 'crmef-secondaire-philosophie-2012', s: 'edu', org: EDU, date: '2012-07', dur: 4, coef: 1,
    t: ['أساتذة التعليم الثانوي التأهيلي (المراكز الجهوية لمهن التربية والتكوين)', 'Enseignants du secondaire qualifiant (CRMEF)'], sp: ['الفلسفة', 'Philosophie'],
    body: R`
@ar
# النص
> ولكن أي شيء أنا إذن؟ "أنا شيء مفكر" وما الشيء المفكر؟ إنه شيء يشك، ويفهم ويتصور، يثبت وينفي ويريد ويتخيل ويحس أيضا، حقا إنه ليس بالأمر اليسير أن تكون هذه كلها من خصائص طبيعتي، ولكن لما لا تكون من خصائصها؟ ألست أنا ذاك الشخص نفسه الذي يشك الآن في كل شيء على التقريب، وهو مع ذلك يفهم بعض الأشياء ويتصورها ويؤكد أنها وحدها صحيحة، وينكر سائر ما عداها، ويريد أن يعرف غيرها، ويأبى أن يخدع ويتصور أشياء كثيرة على الرغم منه أحيانا، ويحس منها الكثير أيضا بواسطة أعضاء الجسم؟ فهل هنالك من ذلك كله شيء لا يعادل في صحته اليقين بأني موجود، حتى لو كنت نائما دائما وكان من منحني الوجود يبذل كل ما في وسعه من مهارة لإضلالي؟ وهل هنالك أيضا صفة من هذه الصفات يمكن تمييزها عن فكري أو يمكن القول بأنها منفصلة عني؟ فبديهي كل البداهة أنني أنا الذي أشك وأنا الذي أفهم وأنا الذي أرغب، ولا حاجة إلى شيء لزيادة الإيضاح. ومن المحقق كذلك أن لدي القدرة على التخيل: لأنه على الرغم من أنه من الممكن - كما افترضت فيما سبق - أنه لا شيء مما أتخيل بحقيقي، فإن هذه القدرة على التخيل لا تنفك أن تكون جزءا من فكري، وأنا أخيرا الشخص عينه الذي يحس أي الذي يدرك أشياء معينة بواسطة الحواس (...) من هنا بدأت أعرف أي شيء أنا، بقدر من الوضوح والتميز يزيد عما كنت أعرف من قبل.
مرجع النص: ديكارت، تأملات ميتافيزيقية، التأمل الثاني، ترجمة عثمان أمين، المكتبة الأنجلومصرية، الطبعة الثانية 1974، ص 96-103.
# المطلوب
حلل(ي) النص تحليلا فلسفيا، وبين(ي) إلى أي حد يشكل الوعي حقيقة الأنا.
ملحوظة: المطلوب كتابة إنشاء فلسفي متكامل.`
  },
  {
    id: 'crmef-secondaire-education-physique-2012', s: 'edu', org: EDU, date: '2012-07', dur: 4, coef: 1,
    t: ['أساتذة التعليم الثانوي التأهيلي (المراكز الجهوية لمهن التربية والتكوين)', 'Enseignants du secondaire qualifiant (CRMEF)'], sp: ['التربية البدنية والرياضية', 'Éducation physique et sportive'],
    body: R`
@fr
Traitez les deux questions suivantes :
1. Discutez les similitudes et les différences entre le sport et l’Education Physique et Sportive ; (10 points)
2. Montrer comment l’amélioration du niveau de la pratique sportive nécessite une préparation régulière sollicitant les différents facteurs de la performance. (10 points)`
  },
  {
    id: 'centres-formation-instituteurs-maths-sciences-2011', s: 'edu', org: EDU, date: '2011-09', dur: 2, coef: 2,
    t: ['مراكز تكوين المعلمين والمعلمات', 'Centres de formation des instituteurs (CFI)'], sp: ['الرياضيات والعلوم', 'Mathématiques et sciences'],
    body: R`
@ar
# الرياضيات
تمرين 1 (3 ن): أحسب وبسط الأعداد A و B و A + B حيث:
~~~
A = 3/2 - 5/6 × 2/15
B = (7/6 - 3/4) ÷ 2/3
~~~
تمرين 2 (4 ن): حديقة مستطيلة الشكل محيطها هو 160m. ضاعفنا طولها مرتين وعرضها ثلاث مرات فأصبح محيطها 380m. أحسب الطول والعرض الأصليين لهذه الحديقة.
تمرين 3 (4 ن): انطلقت سيارة بسرعة متوسطة ثابتة 90km/h من مدينة A إلى مدينة B علما أن B تبعد عن A بمسافة 495km.
1. احسب المدة الزمنية التي استغرقتها هذه السيارة لقطع المسافة بين المدينتين.
2. وصلت السيارة إلى المدينة B على الساعة 3h15mn بعد الزوال، حدد ساعة انطلاق السيارة من المدينة A.
تمرين 4 (6 ن): ليكن ABCD متوازي أضلاع مركزه I ولتكن K منتصف القطعة [BC] و H مماثلة I بالنسبة للنقطة K. ولتكن M نقطة تقاطع المستقيمين (AB) و (CH).
1. أنشئ الشكل.
2. بين أن IBHC متوازي الأضلاع.
3. أ) بين أن المستقيم (IK) يوازي المستقيم (AB). ب) استنتج طبيعة الرباعي IBMH. علل جوابك.
تمرين 5 (3 ن):
1. أحسب المضاعف المشترك الأصغر للعددين 27 و 45.
2. حدد أصغر عدد صحيح طبيعي أكبر قطعا من 4 حيث باقي قسمته الإقليدية على كل من 27 و 45 هو 4.
# العلوم (تحرر في ورقة مستقلة عن الرياضيات)
## التمرين الأول (10 نقط)
من بين الاقتراحات الآتية، انقل على ورقة تحريرك حرف الاقتراح الصحيح.
1. دارة كهربائية مكونة من بطارية مسطحة وسلك موصل ومصباح، عند إضاءة المصباح فإن:
أ) التيار الكهربائي ينتقل من القطب الموجب إلى القطب السالب.
ب) التيار الكهربائي ينطلق من القطب السالب إلى القطب الموجب.
ج) التيار الكهربائي ينطلق من القطبين معا في آن واحد في اتجاه المصباح.
2. تحدث ظاهرة التركيب الضوئي عند النباتات اليخضورية:
أ) بتواجد الإضاءة.
ب) في غياب الإضاءة.
ج) بتواجد الإضاءة وكذلك في غيابها.
3. عندما يتمدد جسم صلب من حديد فإن:
أ) حجمه يتقلص.
ب) كتلته تزداد.
ج) حجمه يزداد وكتلته لا تتغير.
4. تعبر "نفاذية التربة" عن:
أ) حجم الفراغات المتواجدة بين حبيبات التربة.
ب) قدرة التربة على الاحتفاظ بالماء.
ج) سرعة اختراق الماء للتربة.
5. البارومتر جهاز لقياس:
أ) درجة الحرارة.
ب) الضغط الجوي.
ج) الرطوبة.
6. تنتج أمراض الفاقات الغذائية عن:
أ) الإفراط في التغذية.
ب) افتقار التغذية إلى بعض العناصر الاقتياتية الضرورية.
ج) تناول كمية كبيرة من العناصر الاقتياتية الضرورية.
7. عند الارتفاع في الغلاف الجوي:
أ) ترتفع درجة الحرارة والضغط معا.
ب) تنخفض درجة الحرارة والضغط معا.
ج) ترتفع درجة الحرارة وينخفض الضغط.
8. تعتبر الدهنيات أغذية:
أ) واقية.
ب) بانية.
ج) طاقية.
9. عدد أيام السنة الكبيسة:
أ) 365 يوما
ب) 366 يوما
ج) 377 يوما
10. يتشكل المشيج الأنثوي عند النباتات الزهرية على مستوى:
أ) الأسدية.
ب) المدقة.
ج) التويج.
## التمرين الثاني (5 نقط)
تمثل الوثيقة الآتية تركيبا للدارة الكهربائية المنزلية:
! الرسم غير منقول هنا: عداد، وثلاث صهيرات مرقمة، وفرن كهربائي، ومأخذا تيار، وأربعة مصابيح في الدارة الفرعية الأولى.||Schéma non reproduit : un compteur, trois fusibles numérotés, un four, deux prises et quatre lampes sur le premier circuit.
1. حدد نوع التركيب بين الدارة الفرعية الأولى وباقي الدارات الفرعية الأخرى. (2 ن)
2. تم إغفال تركيب عنصر مهم في هذه الدارة، حدد هذا العنصر ثم بين دوره وموضعه بالنسبة للعداد. (1.5 ن)
3. حدد رقم الصهيرة التي لم تركب تركيبا سليما. (1.5 ن)
## التمرين الثالث (5 نقط)
يلخص الجدول الآتي النظام الغذائي لكائنات تعيش في وسط بحري.
| الحيوان | نظامه الغذائي |
| بلانكتون حيواني (zooplancton) | بلانكتون نباتي (phytoplancton) |
| قرش (requin) | تون |
| أنشوفة (anchois) | إربيان |
| تون (thon) | أنشوفة |
| إربيان (crevette) | بلانكتون حيواني |
| حوت الوال (baleine) | بلانكتون حيواني |
1. اعتمادا على معطيات الجدول، أنجز سلسلة غذائية تتكون من أربع حلقات. (1 ن)
حدث في هذا الوسط صيد مفرط لحيتان الوال، مما نتج عنه ارتفاع في كمية الإربيان.
2. فسر الارتفاع في كمية الإربيان في هذا الوسط. (1 ن)
3. حدد انعكاسات الصيد المفرط لحيتان الوال على هذا الوسط البيئي. (1.5 ن)
4. ماذا تقترح للحفاظ على التوازن البيئي في هذا الوسط؟ (1.5 ن)`
  }
];
