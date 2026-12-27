/* الجمل الجاهزة ديال استوديو الـ CV: نبذة، مهام، مهارات ورسائل، بالعربية والفرنسية والإنجليزية.
 * جمل مكتوبة مسبقا (بلا ذكاء اصطناعي). كل سطر = جملة. ما كنحطوش أرقام ولا إنجازات مخترعة. */
(function () {
  'use strict';
  function L(s) { return s.trim().split('\n').map(function (x) { return x.trim(); }); }
  var LIB = {};
  function add(id, ar, fr, sum, task, sk) {
    function three(a) { return { ar: L(a[0]), fr: L(a[1]), en: L(a[2]) }; }
    LIB[id] = { ar: ar, fr: fr, sum: three(sum), task: three(task), sk: three(sk) };
  }

  add('any', 'عام / خريج جديد', 'Général / jeune diplômé', [
    `خريج(ة) جديد(ة) متحمس(ة)، لدي قدرة كبيرة على التعلم والتأقلم، أبحث عن أول فرصة لإبراز كفاءاتي.
    شخص جدي ومسؤول، أقدر العمل الجماعي واحترام الوقت، ومستعد للتكوين والتطور باستمرار.
    أبحث عن منصب يتيح لي تطبيق ما تعلمته خلال تكويني والمساهمة في تحقيق أهداف المؤسسة.
    أتميز بالتنظيم وحسن الإنصات وسرعة الاندماج في فرق العمل، وأحرص على إنجاز المهام في آجالها.`,
    `Jeune diplômé(e) motivé(e), doté(e) d'une grande capacité d'apprentissage, à la recherche d'une première opportunité professionnelle.
    Personne sérieuse et responsable, appréciant le travail en équipe et attachée au respect des délais.
    À la recherche d'un poste me permettant d'appliquer mes acquis et de contribuer aux objectifs de l'organisme.
    Organisé(e), à l'écoute et rapidement opérationnel(le), avec une réelle volonté de progresser.`,
    `Motivated recent graduate with a strong ability to learn, seeking a first professional opportunity.
    Reliable and responsible team player who values punctuality and quality work.
    Seeking a position where I can apply my training and contribute to the organisation's goals.
    Organised and attentive, quick to adapt to new teams and eager to keep developing.`
  ], [
    `استقبال الزبناء وتوجيههم والإجابة عن استفساراتهم
    إعداد جداول Excel لتتبع سير العمل
    المشاركة في تنظيم الأنشطة واللقاءات
    العمل ضمن فريق لتحقيق الأهداف المحددة
    ترتيب الوثائق وتحيين قواعد المعطيات
    إعداد ملخصات وتقارير دورية عن الأنشطة
    المساعدة في إنجاز المهام اليومية للمصلحة`,
    `Accueil, orientation et information de la clientèle
    Élaboration de tableaux de suivi sur Excel
    Participation à l'organisation d'activités et de réunions
    Travail en équipe pour atteindre les objectifs fixés
    Classement des documents et mise à jour des bases de données
    Rédaction de synthèses et de comptes rendus périodiques
    Appui aux tâches quotidiennes du service`,
    `Welcomed, guided and informed customers
    Built Excel spreadsheets to track daily work
    Helped organise events and meetings
    Worked with the team to meet set objectives
    Filed documents and kept databases up to date
    Prepared regular summaries and activity reports
    Supported the department's day-to-day tasks`
  ], [
    `Microsoft Office
    التواصل
    العمل الجماعي
    تنظيم الوقت
    التأقلم
    روح المسؤولية
    حل المشاكل
    روح المبادرة`,
    `Microsoft Office
    Communication
    Travail d'équipe
    Gestion du temps
    Adaptabilité
    Sens des responsabilités
    Résolution de problèmes
    Esprit d'initiative`,
    `Microsoft Office
    Communication
    Teamwork
    Time management
    Adaptability
    Sense of responsibility
    Problem solving
    Initiative`
  ]);

  add('it', 'المعلوميات', 'Informatique', [
    `تقني متخصص في المعلوميات، متمكن من تطوير التطبيقات وصيانة الشبكات، أبحث عن فرصة للمساهمة في مشاريع التحول الرقمي.
    خريج في التنمية المعلوماتية، شغوف بحل المشاكل التقنية والتعلم المستمر، وقادر على العمل بفعالية ضمن فريق.
    مطور ويب أهتم بجودة الشيفرة وسهولة الاستعمال، وأحرص على فهم حاجات المستعملين قبل اقتراح الحلول.
    تقني دعم معلوماتي، أجيد تشخيص الأعطاب وشرح الحلول للمستعملين بلغة بسيطة وواضحة.`,
    `Technicien spécialisé en informatique, maîtrisant le développement d'applications et la maintenance réseau, souhaitant contribuer à des projets de transformation digitale.
    Diplômé en développement informatique, passionné par la résolution de problèmes techniques et l'apprentissage continu.
    Développeur web attentif à la qualité du code et à l'expérience utilisateur, à l'écoute des besoins métiers.
    Technicien support, à l'aise dans le diagnostic des pannes et la vulgarisation des solutions auprès des utilisateurs.`,
    `IT technician skilled in application development and network maintenance, looking to contribute to digital transformation projects.
    Software development graduate with a passion for solving technical problems and continuous learning.
    Web developer focused on clean code, usability and a clear understanding of user needs.
    IT support technician experienced in diagnosing faults and explaining solutions in plain language.`
  ], [
    `تطوير وصيانة تطبيقات الويب
    تركيب وإصلاح الحواسيب والطابعات
    إدارة الشبكة المحلية وحسابات المستعملين
    تكوين ومساعدة الموظفين في استعمال البرامج
    حماية المعطيات وأخذ نسخ احتياطية
    تصميم قواعد البيانات وتحسين أدائها
    اختبار التطبيقات وتصحيح الأخطاء
    تحرير الوثائق التقنية ودلائل الاستعمال`,
    `Développement et maintenance d'applications web
    Installation et dépannage du parc informatique
    Administration du réseau local et des comptes utilisateurs
    Assistance et formation des utilisateurs
    Sauvegarde et sécurité des données
    Conception et optimisation de bases de données
    Tests applicatifs et correction des anomalies
    Rédaction de documentation technique et de guides`,
    `Developed and maintained web applications
    Installed and repaired computers and printers
    Administered the local network and user accounts
    Trained and assisted software users
    Managed data backups and security
    Designed databases and improved their performance
    Tested applications and fixed defects
    Wrote technical documentation and user guides`
  ], [
    `HTML / CSS / JavaScript
    PHP & MySQL
    Python
    الشبكات (Cisco)
    Windows Server
    Linux
    Git
    الأمن المعلوماتي
    حل المشاكل`,
    `HTML / CSS / JavaScript
    PHP & MySQL
    Python
    Réseaux (Cisco)
    Windows Server
    Linux
    Git
    Sécurité informatique
    Résolution de problèmes`,
    `HTML / CSS / JavaScript
    PHP & MySQL
    Python
    Networking (Cisco)
    Windows Server
    Linux
    Git
    IT security
    Troubleshooting`
  ]);

  add('health', 'الصحة والتمريض', 'Santé', [
    `ممرض(ة) متعدد(ة) التخصصات، لدي تجربة في المستعجلات والعلاجات الأساسية، أتميز بالصبر وحسن التعامل مع المرضى.
    خريج(ة) في علوم التمريض وتقنيات الصحة، متحمس(ة) للعمل في المستشفيات والمساهمة في تحسين جودة العلاج.
    مهني(ة) صحة أحرص على سلامة المرضى واحترام قواعد النظافة والتعقيم والسر المهني.
    أجيد العمل ضمن فريق طبي متعدد التخصصات والحفاظ على الهدوء في الحالات المستعجلة.`,
    `Infirmier(ère) polyvalent(e) avec une expérience aux urgences et en soins de base, reconnu(e) pour mon écoute et ma patience.
    Diplômé(e) en soins infirmiers et techniques de santé, motivé(e) à exercer en milieu hospitalier et à améliorer la qualité des soins.
    Professionnel(le) de santé attentif(ve) à la sécurité des patients, aux règles d'hygiène et au secret professionnel.
    À l'aise au sein d'une équipe pluridisciplinaire et capable de garder mon calme en situation d'urgence.`,
    `Versatile nurse with experience in emergency and basic care, known for patience and attentive listening.
    Nursing and health sciences graduate, motivated to work in hospitals and improve the quality of care.
    Healthcare professional committed to patient safety, hygiene standards and confidentiality.
    Comfortable in multidisciplinary medical teams and able to stay calm in emergencies.`
  ], [
    `تقديم العلاجات التمريضية وتتبع حالة المرضى
    تحضير وإعطاء الأدوية حسب الوصفة الطبية
    استقبال وتوجيه المرضى في المستعجلات
    المشاركة في حملات التلقيح والتحسيس
    ملء الملفات الطبية وتتبعها
    مراقبة العلامات الحيوية وتسجيلها
    تعقيم الأدوات واحترام قواعد النظافة
    مواكبة المرضى وأسرهم وتقديم الإرشادات`,
    `Réalisation des soins infirmiers et suivi des patients
    Préparation et administration des traitements prescrits
    Accueil et orientation des patients aux urgences
    Participation aux campagnes de vaccination et de sensibilisation
    Tenue et suivi des dossiers médicaux
    Surveillance et relevé des constantes vitales
    Stérilisation du matériel et respect des règles d'hygiène
    Accompagnement et information des patients et de leurs familles`,
    `Provided nursing care and monitored patients
    Prepared and administered prescribed treatments
    Received and triaged emergency patients
    Took part in vaccination and awareness campaigns
    Completed and maintained medical records
    Monitored and recorded vital signs
    Sterilised equipment and followed hygiene protocols
    Supported and informed patients and their families`
  ], [
    `العلاجات الأساسية
    الإسعافات الأولية
    تتبع العلامات الحيوية
    التعقيم والنظافة
    التواصل مع المرضى
    العمل تحت الضغط
    السر المهني`,
    `Soins de base
    Premiers secours
    Surveillance des constantes
    Hygiène et asepsie
    Communication avec les patients
    Gestion du stress
    Secret professionnel`,
    `Basic nursing care
    First aid
    Vital signs monitoring
    Hygiene and asepsis
    Patient communication
    Working under pressure
    Confidentiality`
  ]);

  add('teach', 'التعليم', 'Enseignement', [
    `أستاذ(ة) متحمس(ة)، لدي تجربة في الدعم والتقوية، أؤمن بالتعلم النشيط وأجيد التواصل مع التلاميذ بطريقة بسيطة وواضحة.
    حاصل(ة) على الإجازة مع رغبة قوية في مزاولة مهنة التدريس والمساهمة في تحسين جودة التعليم.
    أحرص على تكييف الدروس مع مستوى كل تلميذ وعلى خلق جو إيجابي داخل القسم.
    أوظف الوسائل الرقمية والأنشطة التطبيقية لتحفيز المتعلمين وترسيخ المكتسبات.`,
    `Enseignant(e) motivé(e), expérimenté(e) en soutien scolaire, adepte des pédagogies actives et d'une communication claire avec les élèves.
    Titulaire d'une licence, animé(e) par la vocation d'enseigner et de contribuer à la qualité de l'enseignement.
    Soucieux(se) d'adapter les cours au niveau de chaque élève et d'instaurer un climat de classe positif.
    À l'aise avec les outils numériques et les activités pratiques pour motiver les apprenants.`,
    `Motivated teacher with tutoring experience, committed to active learning and clear communication with pupils.
    Bachelor's degree holder with a genuine vocation for teaching and improving the quality of education.
    Careful to adapt lessons to each pupil's level and to build a positive classroom climate.
    Confident using digital tools and hands-on activities to engage learners.`
  ], [
    `تحضير الدروس والجذاذات
    تقديم حصص الدعم والتقوية
    تقويم التلاميذ وتتبع تقدمهم
    تنشيط الأندية التربوية
    التواصل مع أولياء الأمور
    إعداد وسائل تعليمية رقمية
    تدبير القسم وتنظيم العمل في مجموعات`,
    `Préparation des cours et des fiches pédagogiques
    Animation de séances de soutien scolaire
    Évaluation et suivi des progrès des élèves
    Animation de clubs éducatifs
    Communication avec les parents
    Création de supports pédagogiques numériques
    Gestion de classe et organisation du travail en groupes`,
    `Prepared lessons and lesson plans
    Delivered tutoring and support sessions
    Assessed pupils and tracked their progress
    Ran educational clubs
    Communicated with parents
    Created digital teaching materials
    Managed the classroom and organised group work`
  ], [
    `التخطيط البيداغوجي
    تدبير القسم
    التقويم التربوي
    التكنولوجيا في التعليم
    التواصل
    الصبر
    الإبداع`,
    `Planification pédagogique
    Gestion de classe
    Évaluation
    Numérique éducatif
    Communication
    Patience
    Créativité`,
    `Lesson planning
    Classroom management
    Assessment
    Educational technology
    Communication
    Patience
    Creativity`
  ]);

  add('admin', 'الإدارة والتسيير', 'Administration', [
    `متصرف(ة) منظم(ة) ودقيق(ة)، متمكن(ة) من تدبير الملفات الإدارية والتواصل مع المرتفقين.
    خريج(ة) في التسيير، لدي قدرة على التنظيم وتدبير الوقت وإعداد التقارير بجودة عالية.
    أجيد التحرير الإداري وتتبع المراسلات، مع احترام السرية والمساطر المعمول بها.
    أسعى إلى تبسيط الإجراءات وتحسين جودة الخدمات المقدمة للمرتفقين.`,
    `Profil administratif organisé et rigoureux, maîtrisant la gestion des dossiers et l'accueil des usagers.
    Diplômé(e) en gestion, doté(e) d'un sens aigu de l'organisation et de la rédaction de rapports.
    À l'aise en rédaction administrative et en suivi du courrier, dans le respect de la confidentialité et des procédures.
    Soucieux(se) de simplifier les démarches et d'améliorer la qualité du service rendu.`,
    `Organised and thorough administrator, skilled in file management and dealing with the public.
    Management graduate with strong organisation, time management and report-writing skills.
    Experienced in administrative writing and correspondence, with respect for confidentiality and procedures.
    Committed to simplifying processes and improving service quality.`
  ], [
    `تدبير البريد الوارد والصادر
    إعداد التقارير والمراسلات الإدارية
    استقبال وتوجيه المرتفقين
    أرشفة الوثائق ورقيا ورقميا
    تتبع ملفات الموارد البشرية
    تنظيم الاجتماعات وتحرير محاضرها
    تحيين لوحات القيادة والمؤشرات
    تتبع الطلبيات والعلاقة مع الموردين`,
    `Gestion du courrier arrivée et départ
    Rédaction de rapports et de correspondances
    Accueil et orientation des usagers
    Archivage physique et numérique
    Suivi des dossiers du personnel
    Organisation des réunions et rédaction des procès-verbaux
    Mise à jour des tableaux de bord et des indicateurs
    Suivi des commandes et relation avec les fournisseurs`,
    `Managed incoming and outgoing mail
    Drafted reports and official correspondence
    Received and guided members of the public
    Archived paper and digital documents
    Maintained personnel files
    Organised meetings and wrote the minutes
    Updated dashboards and performance indicators
    Tracked orders and liaised with suppliers`
  ], [
    `التحرير الإداري
    Microsoft Excel
    تدبير الأرشيف
    الاستقبال والتواصل
    تنظيم الوقت
    السرية
    تدبير الاجتماعات`,
    `Rédaction administrative
    Microsoft Excel
    Gestion des archives
    Accueil et communication
    Gestion du temps
    Discrétion
    Organisation de réunions`,
    `Administrative writing
    Microsoft Excel
    Records management
    Front desk and communication
    Time management
    Discretion
    Meeting coordination`
  ]);

  add('eng', 'الهندسة والتقنيات', 'Génie et technique', [
    `تقني في الهندسة المدنية، لدي تجربة في تتبع الأوراش ومراقبة جودة الأشغال، متمكن من AutoCAD وقراءة التصاميم.
    مهندس(ة) قادر(ة) على تسيير المشاريع من الدراسة إلى التنفيذ، مع احترام الآجال والميزانية.
    تقني صيانة، أجيد تشخيص الأعطاب الكهربائية والميكانيكية وبرمجة الصيانة الوقائية.
    أولي أهمية كبيرة لشروط السلامة والجودة وللتنسيق الجيد بين مختلف المتدخلين.`,
    `Technicien en génie civil, expérimenté en suivi de chantiers et contrôle qualité, maîtrisant AutoCAD et la lecture de plans.
    Ingénieur(e) capable de piloter des projets de l'étude à la réalisation, dans le respect des délais et des budgets.
    Technicien de maintenance, à l'aise dans le diagnostic des pannes électriques et mécaniques et la maintenance préventive.
    Attaché(e) aux exigences de sécurité et de qualité ainsi qu'à la bonne coordination des intervenants.`,
    `Civil engineering technician experienced in site supervision and quality control, proficient in AutoCAD and plan reading.
    Engineer able to manage projects from design to delivery, on time and within budget.
    Maintenance technician skilled in diagnosing electrical and mechanical faults and planning preventive maintenance.
    Strongly committed to safety, quality and good coordination between stakeholders.`
  ], [
    `تتبع الأوراش ومراقبة جودة الأشغال
    إنجاز التصاميم بـ AutoCAD
    إعداد المتريات والتكاليف
    تحرير محاضر الورش
    التنسيق مع المقاولات ومكاتب الدراسات
    برمجة وإنجاز أشغال الصيانة الوقائية
    تشخيص الأعطاب وإصلاح المعدات
    السهر على احترام شروط السلامة`,
    `Suivi de chantier et contrôle qualité
    Réalisation de plans sur AutoCAD
    Établissement des métrés et devis
    Rédaction des procès-verbaux de chantier
    Coordination avec les entreprises et bureaux d'études
    Planification et réalisation de la maintenance préventive
    Diagnostic des pannes et réparation des équipements
    Veille au respect des consignes de sécurité`,
    `Supervised construction sites and controlled quality
    Produced drawings in AutoCAD
    Prepared quantity surveys and cost estimates
    Wrote site meeting minutes
    Coordinated with contractors and design offices
    Planned and carried out preventive maintenance
    Diagnosed faults and repaired equipment
    Ensured compliance with safety rules`
  ], [
    `AutoCAD
    Robot / Covadis
    تتبع الأوراش
    المتريات
    السلامة في الورش
    MS Project
    الصيانة الوقائية
    قراءة التصاميم`,
    `AutoCAD
    Robot / Covadis
    Suivi de chantier
    Métrés
    Sécurité chantier
    MS Project
    Maintenance préventive
    Lecture de plans`,
    `AutoCAD
    Robot / Covadis
    Site supervision
    Quantity surveying
    Site safety
    MS Project
    Preventive maintenance
    Plan reading`
  ]);

  add('fin', 'المحاسبة والمالية', 'Finance et comptabilité', [
    `محاسب(ة) دقيق(ة)، متمكن(ة) من المحاسبة العامة والتصريحات الضريبية.
    خريج(ة) في التدبير المالي والمحاسباتي، لدي حس تحليلي وقدرة على تتبع الميزانية.
    أحرص على دقة الأرقام واحترام الآجال القانونية وسرية المعطيات المالية.
    أجيد إعداد الجداول والتقارير المالية التي تساعد على اتخاذ القرار.`,
    `Comptable rigoureux(se), maîtrisant la comptabilité générale et les déclarations fiscales.
    Diplômé(e) en gestion financière et comptable, doté(e) d'un esprit d'analyse et du sens du suivi budgétaire.
    Attaché(e) à l'exactitude des chiffres, au respect des échéances légales et à la confidentialité des données.
    À l'aise dans l'élaboration de tableaux et de rapports financiers d'aide à la décision.`,
    `Meticulous accountant with a solid command of general accounting and tax returns.
    Finance and accounting graduate with an analytical mind and budget monitoring skills.
    Committed to accuracy, legal deadlines and the confidentiality of financial data.
    Skilled at producing financial tables and reports that support decision-making.`
  ], [
    `تسجيل العمليات المحاسبية
    إعداد التصريحات الضريبية
    تتبع تنفيذ الميزانية
    إنجاز المقاربات البنكية
    إعداد القوائم التركيبية
    إعداد الفواتير وتتبع التحصيل
    تحليل الفوارق وإعداد التقارير المالية`,
    `Saisie des opérations comptables
    Préparation des déclarations fiscales
    Suivi de l'exécution budgétaire
    Réalisation des rapprochements bancaires
    Préparation des états de synthèse
    Facturation et suivi du recouvrement
    Analyse des écarts et reporting financier`,
    `Recorded accounting transactions
    Prepared tax returns
    Monitored budget execution
    Performed bank reconciliations
    Prepared financial statements
    Issued invoices and followed up on payments
    Analysed variances and produced financial reports`
  ], [
    `المحاسبة العامة
    الجبايات
    Sage
    Microsoft Excel
    التحليل المالي
    تتبع الميزانية
    الدقة`,
    `Comptabilité générale
    Fiscalité
    Sage
    Microsoft Excel
    Analyse financière
    Suivi budgétaire
    Rigueur`,
    `General accounting
    Taxation
    Sage
    Microsoft Excel
    Financial analysis
    Budget monitoring
    Attention to detail`
  ]);

  add('law', 'القانون', 'Droit', [
    `خريج(ة) في القانون، متمكن(ة) من البحث القانوني وتحرير المذكرات والعقود.
    أتميز بالدقة في تحليل النصوص القانونية والقدرة على تلخيص الملفات المعقدة بوضوح.
    أحرص على السر المهني والنزاهة واحترام الآجال القانونية في معالجة الملفات.`,
    `Diplômé(e) en droit, maîtrisant la recherche juridique et la rédaction de notes et de contrats.
    Rigoureux(se) dans l'analyse des textes et capable de synthétiser clairement des dossiers complexes.
    Attaché(e) au secret professionnel, à l'intégrité et au respect des délais légaux.`,
    `Law graduate skilled in legal research and drafting memos and contracts.
    Rigorous in analysing legal texts and able to summarise complex files clearly.
    Committed to confidentiality, integrity and legal deadlines.`
  ], [
    `إنجاز أبحاث قانونية وتتبع المستجدات التشريعية
    تحرير العقود والمراسلات القانونية
    دراسة الملفات وإعداد مذكرات تلخيصية
    تتبع المساطر والآجال القانونية
    ترتيب وأرشفة الملفات القانونية`,
    `Recherche juridique et veille législative
    Rédaction de contrats et de correspondances juridiques
    Étude des dossiers et rédaction de notes de synthèse
    Suivi des procédures et des délais légaux
    Classement et archivage des dossiers juridiques`,
    `Conducted legal research and monitored new legislation
    Drafted contracts and legal correspondence
    Reviewed files and wrote summary memos
    Tracked legal procedures and deadlines
    Organised and archived legal files`
  ], [
    `البحث القانوني
    تحرير العقود
    التحليل والتلخيص
    قانون الشغل
    القانون الإداري
    السر المهني`,
    `Recherche juridique
    Rédaction de contrats
    Analyse et synthèse
    Droit du travail
    Droit administratif
    Secret professionnel`,
    `Legal research
    Contract drafting
    Analysis and synthesis
    Employment law
    Administrative law
    Confidentiality`
  ]);

  add('sales', 'التجارة والتسويق', 'Commerce et marketing', [
    `مستشار(ة) تجاري(ة) أجيد الإنصات لحاجات الزبناء واقتراح الحلول المناسبة لهم.
    خريج(ة) في التسويق، مهتم(ة) بالتواصل الرقمي وتحليل السوق وتطوير العلاقة مع الزبناء.
    أتميز بحسن التواصل وروح الفريق والحرص على بلوغ الأهداف التجارية.`,
    `Conseiller(ère) commercial(e) à l'écoute des besoins des clients et capable de proposer des solutions adaptées.
    Diplômé(e) en marketing, intéressé(e) par la communication digitale, l'analyse du marché et la relation client.
    Bon relationnel, esprit d'équipe et réelle orientation vers les objectifs commerciaux.`,
    `Sales adviser who listens to customers' needs and offers suitable solutions.
    Marketing graduate interested in digital communication, market analysis and customer relations.
    Strong communicator and team player, focused on reaching sales targets.`
  ], [
    `استقبال الزبناء وتقديم النصح لهم
    البحث عن زبناء جدد وتتبع العلاقة معهم
    إعداد عروض الأثمان ومعالجة الطلبيات
    تدبير الصندوق وتتبع المبيعات
    تنشيط صفحات التواصل الاجتماعي
    تنظيم الرفوف وتتبع المخزون
    معالجة شكايات الزبناء`,
    `Accueil et conseil de la clientèle
    Prospection et suivi du portefeuille clients
    Établissement des devis et traitement des commandes
    Tenue de caisse et suivi des ventes
    Animation des réseaux sociaux
    Mise en rayon et suivi des stocks
    Traitement des réclamations clients`,
    `Welcomed and advised customers
    Prospected new clients and managed the customer portfolio
    Prepared quotes and processed orders
    Handled the till and tracked sales
    Managed social media pages
    Stocked shelves and monitored inventory
    Resolved customer complaints`
  ], [
    `البيع والتفاوض
    العلاقة مع الزبناء
    التسويق الرقمي
    تتبع المخزون
    الإقناع
    العمل بالأهداف`,
    `Vente et négociation
    Relation client
    Marketing digital
    Gestion des stocks
    Force de persuasion
    Travail par objectifs`,
    `Sales and negotiation
    Customer relations
    Digital marketing
    Stock management
    Persuasion
    Target-driven work`
  ]);

  add('logi', 'النقل واللوجستيك', 'Transport et logistique', [
    `تقني(ة) في اللوجستيك، متمكن(ة) من تدبير المخزون وتتبع الشحنات وتنظيم المستودع.
    سائق مهني، ألتزم بقواعد السلامة الطرقية واحترام مواعيد التسليم.
    أتميز بالتنظيم والدقة والقدرة على العمل وفق آجال محددة.`,
    `Technicien(ne) en logistique, maîtrisant la gestion des stocks, le suivi des expéditions et l'organisation d'entrepôt.
    Chauffeur professionnel, attaché au respect du code de la route et des délais de livraison.
    Organisé(e), précis(e) et habitué(e) à travailler dans des délais serrés.`,
    `Logistics technician skilled in stock management, shipment tracking and warehouse organisation.
    Professional driver committed to road safety and on-time delivery.
    Organised, accurate and used to working to tight deadlines.`
  ], [
    `استلام البضائع ومراقبة مطابقتها
    تتبع المخزون وإنجاز الجرد
    تحضير الطلبيات وشحنها
    برمجة عمليات التسليم وتتبعها
    إعداد وثائق النقل
    الصيانة اليومية للمركبة`,
    `Réception et contrôle de conformité des marchandises
    Suivi des stocks et réalisation des inventaires
    Préparation et expédition des commandes
    Planification et suivi des livraisons
    Établissement des documents de transport
    Entretien quotidien du véhicule`,
    `Received goods and checked conformity
    Tracked stock and carried out inventories
    Picked, packed and shipped orders
    Scheduled and monitored deliveries
    Prepared transport documents
    Performed daily vehicle checks`
  ], [
    `تدبير المخزون
    الجرد
    تحضير الطلبيات
    السلامة الطرقية
    Microsoft Excel
    احترام الآجال`,
    `Gestion des stocks
    Inventaire
    Préparation de commandes
    Sécurité routière
    Microsoft Excel
    Respect des délais`,
    `Stock management
    Inventory
    Order picking
    Road safety
    Microsoft Excel
    Meeting deadlines`
  ]);

  add('hotel', 'السياحة والفندقة', 'Tourisme et hôtellerie', [
    `مهني(ة) في الفندقة، أحرص على راحة الضيوف وجودة الاستقبال والخدمة.
    خريج(ة) في السياحة، أجيد التواصل مع زبناء من جنسيات مختلفة بعدة لغات.
    أتميز باللباقة وحسن المظهر والقدرة على العمل في أوقات متغيرة.`,
    `Professionnel(le) de l'hôtellerie, attentif(ve) au confort des clients et à la qualité de l'accueil et du service.
    Diplômé(e) en tourisme, à l'aise avec une clientèle internationale et plusieurs langues.
    Courtois(e), de bonne présentation et disponible pour des horaires variables.`,
    `Hospitality professional dedicated to guest comfort and high-quality service.
    Tourism graduate comfortable with international guests and several languages.
    Courteous, well presented and available for flexible working hours.`
  ], [
    `استقبال الضيوف وتدبير الحجوزات
    الإجابة عن طلبات الزبناء وحل مشاكلهم
    تحضير القاعة وخدمة الموائد
    تحضير الأطباق مع احترام قواعد النظافة
    تقديم المعلومات السياحية للزوار`,
    `Accueil des clients et gestion des réservations
    Traitement des demandes et résolution des problèmes
    Mise en place de la salle et service à table
    Préparation des plats dans le respect des règles d'hygiène
    Information touristique auprès des visiteurs`,
    `Welcomed guests and managed reservations
    Handled guest requests and solved problems
    Set up the dining room and served tables
    Prepared dishes in line with hygiene rules
    Provided tourist information to visitors`
  ], [
    `الاستقبال
    تدبير الحجوزات
    خدمة الزبناء
    النظافة والسلامة الغذائية
    اللغات الأجنبية
    اللباقة`,
    `Accueil
    Gestion des réservations
    Service client
    Hygiène et sécurité alimentaire
    Langues étrangères
    Courtoisie`,
    `Front desk
    Reservation management
    Customer service
    Food hygiene and safety
    Foreign languages
    Courtesy`
  ]);

  // رسائل الترشيح: مباراة، شركة، تدريب
  var LETTERS = {
    concours: {
      ar: 'السيد المحترم،\n\nيشرفني أن أتقدم إلى سيادتكم بطلب الترشيح لاجتياز مباراة {poste}، المعلن عنها من طرف {org}.\n\nأنا حاصل(ة) على {diplome}، وقد مكنني تكويني من اكتساب كفاءات أساسية مرتبطة بما يلي: {domaine}، إلى جانب روح المسؤولية والانضباط والقدرة على العمل ضمن فريق.\n\nإن رغبتي في الالتحاق بإدارتكم نابعة من إيماني بأهمية الخدمة العمومية، واستعدادي التام لوضع مؤهلاتي في خدمة أهدافكم.\n\nتجدون رفقته ملف الترشيح كاملا. وفي انتظار ردكم الإيجابي، تقبلوا فائق عبارات التقدير والاحترام.',
      fr: "Madame, Monsieur,\n\nJ'ai l'honneur de vous présenter ma candidature au concours de recrutement de {poste}, organisé par : {org}.\n\nTitulaire du diplôme suivant : {diplome}, j'ai acquis au cours de ma formation des compétences solides, notamment : {domaine}, ainsi qu'un grand sens des responsabilités, de la rigueur et du travail en équipe.\n\nIntégrer votre administration représente pour moi l'opportunité de mettre mes compétences au service de l'intérêt général.\n\nVous trouverez ci-joint mon dossier de candidature complet. Dans l'attente d'une suite favorable, je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
      en: 'Dear Sir or Madam,\n\nI am writing to apply for the recruitment competition for the position of {poste}, organised by {org}.\n\nI hold the following qualification: {diplome}. My training has given me solid skills, including {domaine}, together with a strong sense of responsibility, attention to detail and team spirit.\n\nJoining your administration would allow me to put these skills at the service of the public.\n\nPlease find my complete application enclosed. I would welcome the opportunity to discuss it with you and look forward to your reply.\n\nYours faithfully,'
    },
    company: {
      ar: 'تحية طيبة وبعد،\n\nأتقدم إليكم بترشيحي لشغل منصب {poste} لدى {org}.\n\nأنا حاصل(ة) على {diplome}، ومن أهم الكفاءات التي أتوفر عليها: {domaine}. وأنا واثق(ة) من أن هذه الكفاءات ستساعدني على الاندماج بسرعة في فريقكم والمساهمة في تحقيق أهدافكم.\n\nأتميز بالجدية والتنظيم وحب التعلم، وأقدر العمل ضمن فريق طموح.\n\nيسعدني أن أقدم لكم تفاصيل أكثر عن مساري خلال مقابلة، في الوقت الذي يناسبكم.\n\nوتقبلوا فائق الاحترام والتقدير.',
      fr: "Madame, Monsieur,\n\nJe vous adresse ma candidature au poste de {poste} au sein de : {org}.\n\nTitulaire du diplôme suivant : {diplome}, je dispose notamment des compétences suivantes : {domaine}. Elles me permettront de m'intégrer rapidement à votre équipe et de contribuer à vos objectifs.\n\nSérieux(se), organisé(e) et désireux(se) d'apprendre, j'apprécie le travail au sein d'une équipe ambitieuse.\n\nJe serais heureux(se) de vous présenter mon parcours plus en détail lors d'un entretien, à la date qui vous conviendra.\n\nJe vous prie d'agréer, Madame, Monsieur, mes salutations distinguées.",
      en: 'Dear Hiring Manager,\n\nI am writing to apply for the position of {poste} at {org}.\n\nI hold the following qualification: {diplome}, and my key skills include {domaine}. I am confident that they would help me settle in quickly and contribute to your goals.\n\nI am reliable, organised and eager to learn, and I enjoy working in an ambitious team.\n\nI would be glad to tell you more about my background in an interview at a time that suits you.\n\nYours faithfully,'
    },
    stage: {
      ar: 'تحية طيبة وبعد،\n\nفي إطار تكويني للحصول على {diplome}، أتقدم إليكم بطلب إجراء تدريب بصفة {poste} لدى {org}.\n\nأتوفر على معارف أولية تشمل: {domaine}، وأرغب في تطويرها من خلال الاحتكاك بواقع العمل والتعلم من خبرة فريقكم.\n\nأنا مستعد(ة) للالتزام بقواعد مؤسستكم وإنجاز المهام التي ستسند إلي بكل جدية.\n\nوفي انتظار ردكم، تقبلوا فائق الاحترام والتقدير.',
      fr: "Madame, Monsieur,\n\nDans le cadre de ma formation ({diplome}), je sollicite un stage en qualité de {poste} au sein de : {org}.\n\nJe dispose de premières connaissances, notamment : {domaine}, que je souhaite approfondir au contact du terrain et de l'expérience de votre équipe.\n\nJe m'engage à respecter les règles de votre établissement et à accomplir avec sérieux les missions qui me seront confiées.\n\nDans l'attente de votre réponse, je vous prie d'agréer, Madame, Monsieur, mes salutations distinguées.",
      en: 'Dear Sir or Madam,\n\nAs part of my studies ({diplome}), I would like to apply for an internship as {poste} at {org}.\n\nI already have a basic knowledge of {domaine}, which I would like to develop through practical work and by learning from your team.\n\nI will respect your organisation\'s rules and carry out the tasks entrusted to me with care.\n\nThank you for considering my application. I look forward to your reply.\n\nYours faithfully,'
    }
  };
  // "de comptable" / "d’ingénieur". نفس القاعدة فـ doc-models.js
  function elide(s) { return /^(?:[aeiouàâäéèêëîïôöûüœæ]|h(?:ôt|ôpi|omme|uissier|ygi|istor|ydr))/i.test(s) && !/^(?:onz|oui)/i.test(s); }
  window.MM_CV = { LIB: LIB, LETTERS: LETTERS, elide: elide };
})();
