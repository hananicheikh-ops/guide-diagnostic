// Version arabe : langue choisie par l'utilisateur (mémorisée), affichage de droite à gauche.
// Les textes de l'interface sont traduits à l'affichage ; le contenu du guide (fiches, symptômes,
// cultures) est traduit à partir du champ A du contenu protégé (voir app.js, loadContent).
let lang = "fr";
try { lang = localStorage.getItem("lang") === "ar" ? "ar" : "fr"; } catch (e) {}
export const AR = lang === "ar";
export function setLang(l) { try { localStorage.setItem("lang", l); } catch (e) {} location.reload(); }

export const TYPES_AR = { F: "فطر / أوميسيت", B: "بكتيريا", V: "فيروس", N: "نيماتودا", R: "آفة (حشرة، أكاروس، حيوان)", P: "اضطراب غير حيوي", A: "نبات طفيلي" };
// Autres noms courants des cultures, pour la recherche en arabe.
export const SYN_AR = { tomate: "بندورة", pdt: "بطاطا", poivron: "فليفلة", aubergine: "بدنجان", courgette: "كوسا قرع", melon: "شمام", pasteque: "دلاح جح", haricot: "لوبيا", fraise: "فريز", chou: "ملفوف", carotte: "خيزو", laitue: "خص", gombo: "بامية باميا", niebe: "لوبيا نيبي", patate: "بطاطا حلوة بطاطة" };
export const ORG_AR = { d: "التوزيع والظروف", i: "الآفات المشاهدة", f: "الأوراق", p: "النبات كاملا", t: "الساق والعنق", fr: "الثمار والقرون", e: "السنابل والعناقيد والحبوب", r: "الجذور والدرنات والأبصال" };

const T = {
  // Lutte chimique (administrateurs)
  "Lutte chimique": "المكافحة الكيميائية",
  "Visible par les administrateurs seulement": "مرئي للمسؤولين فقط",
  "Matière active": "المادة الفعالة",
  "Groupe": "المجموعة",
  "Dose par hectare": "الجرعة في الهكتار",
  "Délai avant récolte": "المهلة قبل الجني",
  "Source": "المصدر",
  "Doses en grammes de matière active, pas en quantité de produit commercial. Vérifiez toujours l'étiquette du produit et son homologation en cours avant de conseiller un traitement.": "الجرعات بالغرام من المادة الفعالة، وليست بكمية المنتج التجاري. تحقق دائما من ملصق المنتج ومن سريان ترخيصه قبل النصح بأي معالجة.",
  "La partie « Lutte chimique » n'est pas accessible : publiez les nouvelles règles Firestore, puis rechargez la page.": "قسم «المكافحة الكيميائية» غير متاح: انشر قواعد Firestore الجديدة ثم أعد تحميل الصفحة.",
  // Méthode de terrain, saison, tests au champ
  "Regarder la parcelle de loin": "انظر إلى الحقل من بعيد",
  "Questionner le producteur": "استجوب المنتج",
  "Examiner le plant entier": "افحص النبتة كاملة",
  "Chercher l'agent": "ابحث عن المسبب",
  "Cocher les symptômes dans le guide": "حدد الأعراض في الدليل",
  "Confirmer et suivre": "أكد وتابع",
  "Les plants malades sont-ils dispersés, en foyers qui s'agrandissent, en lignes, en bordure ou partout ? Une répartition géométrique oriente vers un trouble abiotique (eau, sel, traitement) ; des foyers qui s'étendent, vers une maladie ou un ravageur.": "هل النباتات المريضة متفرقة، أم في بؤر تتسع، أم على خطوط، أم على الحافة، أم في كل مكان؟ التوزيع الهندسي يشير إلى اضطراب غير حيوي (ماء، ملح، معالجة)؛ والبؤر التي تتسع تشير إلى مرض أو آفة.",
  "Date de plantation, origine des plants et des semences, culture précédente, irrigation, engrais et traitements des deux dernières semaines, météo récente (pluie, vent chaud, nuits fraîches).": "تاريخ الغرس، مصدر الشتلات والبذور، الزراعة السابقة، الري، الأسمدة والمعالجات خلال الأسبوعين الأخيرين، الطقس الأخير (مطر، رياح حارة، ليال باردة).",
  "Du haut vers le bas : dessous des feuilles, fleurs, tige, collet et racines. Arrachez toujours un plant malade et un plant sain avec leur motte pour les comparer.": "من الأعلى إلى الأسفل: تحت الأوراق، الأزهار، الساق، العنق والجذور. اقلع دائما نبتة مريضة ونبتة سليمة مع كتلة التراب لمقارنتهما.",
  "Insecte ou acarien visible à la loupe, feutrage, poudre, sclérotes, exsudat bactérien. Faites le test « Vérifier au champ » indiqué dans la fiche.": "حشرة أو عنكبوت ظاهر بالعدسة، زغب، مسحوق، أجسام حجرية، إفراز بكتيري. قم باختبار « تحقق في الحقل » المذكور في البطاقة.",
  "Cochez seulement ce que vous observez réellement, puis lisez « Ne pas confondre avec » pour les deux ou trois premières fiches.": "حدد فقط ما تلاحظه فعلا، ثم اقرأ « لا تخلط مع » في البطاقتين أو الثلاث الأولى.",
  "En cas de doute, ou pour un virus ou une bactérie dangereuse, envoyez un échantillon à un laboratoire. Revenez voir la parcelle quelques jours plus tard pour suivre l'évolution.": "في حالة الشك، أو إذا تعلق الأمر بفيروس أو بكتيريا خطيرة، أرسل عينة إلى مختبر. عد إلى الحقل بعد بضعة أيام لمتابعة التطور.",
  "Une loupe x10 (x20 pour les acariens microscopiques)": "عدسة مكبرة ×10 (×20 للعناكب المجهرية)",
  "Un couteau ou un cutter pour fendre les tiges et les fruits": "سكين أو قاطع لشق السيقان والثمار",
  "Une pelle ou un transplantoir pour arracher les plants avec la motte": "مجرفة أو أداة غرس لقلع النباتات مع كتلة التراب",
  "Un verre transparent et de l'eau claire pour le test des bactéries": "كأس شفاف وماء صاف لاختبار البكتيريا",
  "Une feuille de papier blanc pour secouer les insectes et les acariens": "ورقة بيضاء لهز الحشرات والعناكب فوقها",
  "Des sacs plastiques, du papier journal, un marqueur et une glacière": "أكياس بلاستيكية وورق جرائد وقلم تعليم وصندوق تبريد",
  "Un téléphone pour photographier et envoyer la photo depuis le guide": "هاتف للتصوير وإرسال الصورة من الدليل",
  "Prélevez des plants qui montrent le début des symptômes : sur un plant mort ou pourri, le laboratoire ne peut plus isoler l'agent.": "خذ نباتات تظهر عليها بداية الأعراض: على نبتة ميتة أو متعفنة لا يستطيع المختبر عزل المسبب.",
  "Envoyez le plant entier avec ses racines et sa motte, la motte enveloppée dans un sac plastique fermé autour du collet.": "أرسل النبتة كاملة مع جذورها وكتلة التراب، مع لف الكتلة في كيس بلاستيكي مغلق حول العنق.",
  "Feuilles et fruits : dans du papier journal sec puis dans un sac, sans les laver ni les mouiller.": "الأوراق والثمار: في ورق جرائد جاف ثم في كيس، دون غسلها أو تبليلها.",
  "Nématodes : 500 g à 1 kg de terre humide prise autour des racines de plusieurs plants, avec des racines, dans un sac fermé, jamais au soleil.": "النيماتودا: 500 غ إلى 1 كغ من تربة رطبة مأخوذة حول جذور عدة نباتات، مع الجذور، في كيس مغلق، وليس تحت الشمس أبدا.",
  "Insectes : dans un petit flacon avec de l'alcool à 70 % ; chenilles et larves de préférence vivantes, avec des feuilles.": "الحشرات: في قنينة صغيرة بها كحول 70 %؛ اليرقات يفضل أن تكون حية مع أوراق.",
  "Gardez les échantillons au frais et à l'ombre, et livrez-les en moins de 48 heures.": "احفظ العينات في مكان بارد وفي الظل، وسلمها في أقل من 48 ساعة.",
  "Notez sur une fiche : culture, variété, lieu, date, surface touchée, pourcentage de plants atteints, traitements récents.": "سجل على بطاقة: الزراعة، الصنف، المكان، التاريخ، المساحة المصابة، نسبة النباتات المصابة، المعالجات الأخيرة.",
  "Rotation : ne replantez pas la même famille au même endroit avant 3 ans (solanacées : tomate, piment, aubergine, pomme de terre ; cucurbitacées ; oignon et ail ; choux ; haricot et niébé).": "الدورة الزراعية: لا تزرع نفس العائلة في نفس المكان قبل 3 سنوات (الباذنجانيات: الطماطم، الفلفل، الباذنجان، البطاطس؛ القرعيات؛ البصل والثوم؛ الكرنب؛ الفاصوليا واللوبيا).",
  "Solarisation en saison chaude : sol humide couvert d'un plastique transparent bien fermé pendant 4 à 6 semaines, entre avril et juin. Elle réduit les nématodes, les champignons du sol et les mauvaises herbes.": "التشميس في الموسم الحار: تربة رطبة مغطاة ببلاستيك شفاف مغلق جيدا لمدة 4 إلى 6 أسابيع بين أبريل ويونيو. يقلل النيماتودا وفطريات التربة والأعشاب الضارة.",
  "Pépinière saine : terreau solarisé, semences saines, filet anti-insectes contre les aleurodes, élimination des plants malades.": "مشتل سليم: تربة مشمسة، بذور سليمة، شباك ضد الحشرات لمنع الذباب الأبيض، إزالة الشتلات المريضة.",
  "Irrigation régulière, de préférence le matin et au pied des plants ; évitez l'eau stagnante et l'aspersion le soir.": "ري منتظم، يفضل في الصباح وعند قاعدة النباتات؛ تجنب الماء الراكد والرش في المساء.",
  "Hygiène : arrachez et détruisez hors du champ les plants virosés et les fruits piqués (enfouissement profond) ; désherbez les bordures qui abritent les insectes vecteurs.": "النظافة: اقلع وأتلف خارج الحقل النباتات المصابة بالفيروس والثمار الموخوزة (دفن عميق)؛ نظف الحواف من الأعشاب التي تأوي الحشرات الناقلة.",
  "Variétés résistantes ou tolérantes chaque fois qu'elles existent (nématodes, TYLCV, fusariose).": "أصناف مقاومة أو متحملة كلما وجدت (النيماتودا، TYLCV، الفيوزاريوم).",
  "Utilisez uniquement des produits homologués par le Comité sahélien des pesticides (CSP) pour la culture et le ravageur visés.": "استعمل فقط المنتجات المرخصة من طرف اللجنة الساحلية للمبيدات (CSP) للزراعة والآفة المستهدفة.",
  "Respectez la dose et le délai avant récolte indiqués sur l'étiquette, surtout pour les légumes consommés frais.": "احترم الجرعة والمدة قبل الحصاد المذكورتين على الملصق، خاصة للخضر التي تؤكل طازجة.",
  "Alternez les familles chimiques (modes d'action différents) pour éviter les résistances, fréquentes chez les aleurodes, Tuta, la teigne du chou et les acariens.": "ناوب بين العائلات الكيميائية (طرق تأثير مختلفة) لتجنب المقاومة، الشائعة عند الذباب الأبيض وتوتا وعثة الكرنب والعناكب.",
  "Portez gants, masque, lunettes et vêtements longs ; ne mangez pas, ne buvez pas et ne fumez pas pendant le traitement.": "البس القفازات والكمامة والنظارات وملابس طويلة؛ لا تأكل ولا تشرب ولا تدخن أثناء المعالجة.",
  "Traitez tôt le matin ou en fin de journée, sans vent, jamais en pleine chaleur ni sur des fleurs visitées par les abeilles.": "عالج في الصباح الباكر أو في آخر النهار، بدون رياح، وليس أبدا في شدة الحرارة ولا على أزهار يزورها النحل.",
  "Ne réutilisez jamais les emballages vides pour l'eau ou les aliments : rincez-les trois fois, percez-les et éliminez-les selon les consignes locales.": "لا تعد أبدا استعمال العبوات الفارغة للماء أو الطعام: اشطفها ثلاث مرات، واثقبها، وتخلص منها حسب التعليمات المحلية.",
  "Stockez les produits dans leur emballage d'origine, fermés à clé, hors de portée des enfants.": "خزن المنتجات في عبواتها الأصلية، تحت القفل، بعيدا عن متناول الأطفال.",
  "Méthode de terrain": "طريقة العمل الميداني",
  "Méthode de diagnostic au champ": "طريقة التشخيص في الحقل",
  "Un bon diagnostic se construit au champ, avant de choisir un traitement. Suivez ces étapes dans l'ordre.": "يبنى التشخيص الجيد في الحقل قبل اختيار أي معالجة. اتبع هذه الخطوات بالترتيب.",
  "La trousse de terrain": "حقيبة العمل الميداني",
  "Prélever un échantillon pour le laboratoire": "أخذ عينة للمختبر",
  "Prévenir plutôt que traiter": "الوقاية خير من العلاج",
  "Utiliser les pesticides sans danger": "استعمال المبيدات بأمان",
  "Chaque fiche du guide complète ces règles : conditions favorables, moyens de lutte et, pour les principales maladies et ravageurs, un test simple à faire au champ.": "تكمل كل بطاقة في الدليل هذه القواعد: الظروف الملائمة، ووسائل المكافحة، وبالنسبة لأهم الأمراض والآفات، اختبار بسيط يجرى في الحقل.",
  "Vérifier au champ": "تحقق في الحقل",
  "Saison actuelle au Sahel": "الموسم الحالي في الساحل",
  "À surveiller en priorité": "يجب مراقبته أولا",
  "Saison fraîche (novembre à février)": "الموسم البارد (من نوفمبر إلى فبراير)",
  "Saison chaude et sèche (mars à juin)": "الموسم الحار والجاف (من مارس إلى يونيو)",
  "Hivernage (juillet à octobre)": "موسم الأمطار (من يوليو إلى أكتوبر)",
  "mildious, pourriture grise, sclérotiniose, oïdium, pucerons, teigne du chou.": "البياض الزغبي، العفن الرمادي، السكليروتينيا، البياض الدقيقي، المن، عثة الكرنب.",
  "coulure des fleurs, aleurodes et viroses, acariens, thrips, nématodes, pourriture charbonneuse, salinité.": "تساقط الأزهار، الذباب الأبيض والأمراض الفيروسية، العناكب، التربس، النيماتودا، العفن الفحمي، الملوحة.",
  "Sclerotium rolfsii, flétrissement bactérien, mouches des fruits, fonte des semis en pépinière, chenilles et criquets.": "Sclerotium rolfsii، الذبول البكتيري، ذباب الثمار، سقوط البادرات في المشتل، اليرقات والجراد.",
  "Un test simple pour confirmer au champ": "اختبار بسيط للتأكيد في الحقل",
  ": couper une tige, secouer une fleur, regarder à la loupe…": ": قطع ساق، هز زهرة، النظر بالعدسة…",
  // En-tête et navigation
  "Guide pratique de diagnostic des maladies": "الدليل العملي لتشخيص الأمراض",
  "Cultures maraîchères et céréales : de l'observation des symptômes à la maladie probable et aux moyens de lutte.": "الزراعات الخضرية والحبوب: من ملاحظة الأعراض إلى المرض المحتمل ووسائل المكافحة.",
  "Réalisé par": "إنجاز",
  "Hannani Cheikh": "حناني الشيخ",
  "Abderrakib Zahid": "عبد الرقيب زاهد",
  "Demander une autorisation d'accès": "طلب ترخيص بالولوج",
  "Se connecter": "تسجيل الدخول",
  "Cultures": "الزراعات",
  "Mes observations": "ملاحظاتي",
  "Observations reçues": "الملاحظات الواردة",
  "Présentation": "تقديم الدليل",
  "Tableau de bord": "لوحة القيادة",
  "Se déconnecter": "تسجيل الخروج",
  "Principaux ravageurs des cultures": "أهم آفات الزراعات",
  "Chargement…": "جار التحميل…",
  "Vérification de votre accès…": "جار التحقق من حق الولوج…",
  // Ravageurs du bandeau et crédits photos
  "Puceron": "المن", "Aleurode": "الذبابة البيضاء", "Thrips": "التربس", "Acarien tétranyque": "العنكبوت الأحمر",
  "Mineuse de la tomate (Tuta)": "حافرة أوراق الطماطم (توتا)", "Chenille de noctuelle": "يرقة النوكتويدات",
  "Mouche mineuse": "الذبابة صانعة الأنفاق", "Nématode à galles": "نيماتودا تعقد الجذور",
  "Tomate": "الطماطم", "Pomme de terre": "البطاطس", "Poivron": "الفلفل", "Aubergine": "الباذنجان", "Concombre": "الخيار",
  "Courgette": "الكوسة", "Melon": "البطيخ الأصفر", "Pastèque": "البطيخ الأحمر", "Laitue": "الخس", "Oignon": "البصل",
  "Ail": "الثوم", "Carotte": "الجزر", "Haricot": "الفاصوليا", "Fraise": "الفراولة", "Chou": "الكرنب", "Gombo": "البامية", "Niébé": "اللوبيا (النيبي)", "Patate douce": "البطاطا الحلوة",
  "Riz": "الأرز", "Mil": "الدخن", "Sorgho": "الذرة الرفيعة", "Maïs": "الذرة",
  "Public domain": "ملك عام",
  // Accès
  "Accès réservé": "ولوج محصور",
  "Vous avez besoin d'une autorisation d'accès pour utiliser ce guide. Envoyez une demande : l'administrateur l'acceptera ou la refusera.": "تحتاج إلى ترخيص بالولوج لاستعمال هذا الدليل. أرسل طلبا: سيقبله المسؤول أو يرفضه.",
  "← Présentation du guide": "→ تقديم الدليل",
  "Demander l'accès": "طلب الولوج",
  "Nom et prénom": "الاسم الكامل",
  "Établissement ou exploitation": "المؤسسة أو الضيعة",
  "Motif de la demande": "سبب الطلب",
  "Ex. : étudiant en protection des plantes, technicien de serre…": "مثال: طالب في وقاية النباتات، تقني بيوت محمية…",
  "E-mail": "البريد الإلكتروني",
  "Mot de passe": "كلمة المرور",
  "Mot de passe (6 caractères minimum)": "كلمة المرور (6 أحرف على الأقل)",
  "Envoyer la demande d'autorisation": "إرسال طلب الترخيص",
  "Votre e-mail et votre mot de passe vous serviront à vous connecter une fois la demande acceptée.": "ستستعمل بريدك الإلكتروني وكلمة المرور لتسجيل الدخول بعد قبول الطلب.",
  "Mot de passe oublié ?": "نسيت كلمة المرور؟",
  "Saisissez d'abord votre e-mail.": "أدخل بريدك الإلكتروني أولا.",
  "Un e-mail de réinitialisation a été envoyé.": "تم إرسال رسالة لإعادة تعيين كلمة المرور.",
  "Indiquez votre nom.": "أدخل اسمك.",
  "Indiquez votre e-mail et votre mot de passe.": "أدخل بريدك الإلكتروني وكلمة المرور.",
  "Demande d'accès": "طلب الولوج",
  "Demande envoyée": "تم إرسال الطلب",
  "Accès refusé": "تم رفض الولوج",
  "Vous avez besoin d'une autorisation d'accès pour utiliser ce guide. Votre demande n'a pas été acceptée par l'administrateur.": "تحتاج إلى ترخيص بالولوج لاستعمال هذا الدليل. لم يقبل المسؤول طلبك.",
  "Accès accordé": "تم منح الولوج",
  "Le contenu du guide n'est pas encore disponible. Réessayez un peu plus tard.": "محتوى الدليل غير متوفر بعد. أعد المحاولة لاحقا.",
  // Erreurs
  "Un compte existe déjà avec cet e-mail : utilisez l'onglet « Se connecter ».": "يوجد حساب بهذا البريد الإلكتروني: استعمل علامة التبويب «تسجيل الدخول».",
  "Le mot de passe doit contenir au moins 6 caractères.": "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.",
  "Adresse e-mail invalide.": "عنوان بريد إلكتروني غير صالح.",
  "E-mail ou mot de passe incorrect.": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  "Trop de tentatives. Réessayez dans quelques minutes.": "محاولات كثيرة جدا. أعد المحاولة بعد بضع دقائق.",
  "Problème de connexion internet. Réessayez.": "مشكلة في الاتصال بالإنترنت. أعد المحاولة.",
  "Opération refusée par le serveur.": "رفض الخادم هذه العملية.",
  "Une erreur est survenue. Réessayez.": "حدث خطأ. أعد المحاولة.",
  // Cultures
  "Choisissez une culture": "اختر زراعة",
  "Sélectionnez la culture observée pour passer au diagnostic.": "اختر الزراعة المعنية للانتقال إلى التشخيص.",
  "Rechercher une culture, une maladie ou un ravageur…": "ابحث عن زراعة أو مرض أو آفة…",
  "Rechercher une culture, une maladie ou un ravageur": "ابحث عن زراعة أو مرض أو آفة",
  "Aucune culture ni aucune fiche ne correspond.": "لا توجد زراعة ولا بطاقة مطابقة.",
  // Diagnostic
  "← Toutes les cultures": "→ كل الزراعات",
  "Cochez les symptômes observés : les maladies les plus probables remontent en tête.": "حدد الأعراض الملاحظة: تظهر الأمراض الأكثر احتمالا في المقدمة.",
  "Symptômes observés": "الأعراض الملاحظة",
  "Effacer la sélection": "مسح الاختيار",
  "Joindre une photo de la maladie observée": "إرفاق صورة للمرض الملاحظ",
  "Photographiez de près l'organe atteint, à la lumière du jour. La photo est envoyée à l'administrateur avec la culture, les symptômes cochés et le diagnostic proposé. Sa réponse apparaîtra dans « Mes observations ».": "صور العضو المصاب عن قرب وفي ضوء النهار. ترسل الصورة إلى المسؤول مع الزراعة والأعراض المحددة والتشخيص المقترح. سيظهر رده في «ملاحظاتي».",
  "Prendre une photo": "التقاط صورة",
  "Choisir dans la galerie": "اختيار من المعرض",
  "Aperçu de la photo": "معاينة الصورة",
  "Aucune photo pour l'instant": "لا توجد صورة حاليا",
  "Commentaire (facultatif)": "تعليق (اختياري)",
  "Ex. : serre n° 3, apparu il y a une semaine, 20 % des plants touchés…": "مثال: البيت المحمي رقم 3، ظهر منذ أسبوع، 20 % من النباتات مصابة…",
  "Envoyer la photo à l'expert": "إرسال الصورة إلى الخبير",
  "Appareil photo": "آلة التصوير",
  "Prendre la photo": "التقاط الصورة",
  "Changer de caméra": "تغيير الكاميرا",
  "Annuler": "إلغاء",
  "Préparation de la photo…": "جار تحضير الصورة…",
  "Cette image ne peut pas être lue. Essayez une photo au format JPEG ou PNG.": "تعذرت قراءة هذه الصورة. جرب صورة بصيغة JPEG أو PNG.",
  "Impossible d'ouvrir la caméra : autorisez l'accès à la caméra dans votre navigateur (icône à gauche de l'adresse), ou choisissez une photo dans la galerie.": "تعذر فتح الكاميرا: اسمح بالولوج إلى الكاميرا في المتصفح، أو اختر صورة من المعرض.",
  "Envoi en cours…": "جار الإرسال…",
  "Photo envoyée. Vous trouverez la réponse de l'expert dans": "تم إرسال الصورة. ستجد رد الخبير في",
  "Diagnostic probable": "التشخيص المحتمل",
  "Pour départager les premières fiches, vérifiez :": "للتمييز بين البطاقات الأولى، تحقق من:",
  "Cochez seulement ce que vous observez réellement.": "لا تحدد إلا ما تلاحظه فعلا.",
  "Aucun symptôme coché : voici toutes les maladies, ravageurs et troubles répertoriés. Cochez les symptômes observés pour obtenir un diagnostic orienté.": "لم تحدد أي عرض: هذه جميع الأمراض والآفات والاضطرابات المسجلة. حدد الأعراض الملاحظة للحصول على تشخيص موجه.",
  "Aucune fiche de cette culture ne correspond à cette combinaison. Vérifiez les symptômes ou faites analyser un échantillon.": "لا توجد بطاقة لهذه الزراعة تطابق هذه التركيبة. تحقق من الأعراض أو أرسل عينة للتحليل.",
  "Orientation à confirmer : plusieurs problèmes peuvent coexister (maladie, ravageur, carence, stress) et se ressembler. Lisez la rubrique « Ne pas confondre avec » et, en cas de doute, envoyez un échantillon à un laboratoire de diagnostic.": "توجيه يجب تأكيده: قد تجتمع عدة مشاكل (مرض، آفة، نقص عنصري، إجهاد) وتتشابه. اقرأ فقرة «لا تخلط مع» وأرسل عينة إلى مختبر للتشخيص عند الشك.",
  "Symptômes caractéristiques": "الأعراض المميزة",
  "Conditions favorables": "الظروف الملائمة",
  "Causes": "الأسباب",
  "Moyens de lutte": "وسائل المكافحة",
  "Correction et prévention": "التصحيح والوقاية",
  "Ne pas confondre avec": "لا تخلط مع",
  "Photos de symptômes": "صور الأعراض",
  "Terrain": "ميدانية",
  "Photo :": "صورة:",
  "iNaturalist (domaine public)": "iNaturalist (ملكية عامة)",
  "I. K. Ihianle, SmartBerry, Nigeria (Zenodo)": "I. K. Ihianle، SmartBerry، نيجيريا (Zenodo)",
  "OLID I, Bangladesh (Zenodo)": "OLID I، بنغلاديش (Zenodo)",
  "S. Thite, K. Patil, Inde (Mendeley Data)": "S. Thite, K. Patil، الهند (Mendeley Data)",
  "TARI Tanzanie, projet EWA-BELT (Zenodo)": "TARI تنزانيا، مشروع EWA-BELT (Zenodo)",
  "Fermer": "إغلاق",
  // Observations
  "Les photos que vous avez envoyées et l'avis de l'expert. Pour en envoyer une nouvelle, choisissez une culture puis utilisez « Joindre une photo » sous le diagnostic.": "الصور التي أرسلتها ورأي الخبير. لإرسال صورة جديدة، اختر زراعة ثم استعمل «إرفاق صورة» أسفل التشخيص.",
  "Agrandir la photo": "تكبير الصورة",
  "Photo agrandie": "صورة مكبرة",
  "Symptômes cochés": "الأعراض المحددة",
  "Diagnostic proposé par le guide": "التشخيص الذي اقترحه الدليل",
  "Commentaire": "تعليق",
  "En attente de l'avis de l'expert": "في انتظار رأي الخبير",
  "Supprimer": "حذف",
  "Vous n'avez encore envoyé aucune photo.": "لم ترسل أي صورة بعد.",
  "Supprimer cette observation ?": "حذف هذه الملاحظة؟",
  "La photo et l'avis seront définitivement effacés.": "ستحذف الصورة والرأي نهائيا.",
  // Présentation
  "← Retour": "→ رجوع",
  "Qu'est-ce que ce guide ?": "ما هو هذا الدليل؟",
  "Un outil d'aide au diagnostic des maladies des cultures maraîchères et des céréales. À partir des symptômes que vous observez au champ ou sous serre, il vous oriente vers les maladies les plus probables et vous indique comment les reconnaître et les combattre.": "أداة للمساعدة على تشخيص أمراض الزراعات الخضرية والحبوب. انطلاقا من الأعراض التي تلاحظها في الحقل أو داخل البيت المحمي، يوجهك نحو الأمراض الأكثر احتمالا ويبين لك كيف تتعرف عليها وتكافحها.",
  "Il s'adresse aux étudiants en agronomie et en protection des plantes, aux techniciens de serre, aux conseillers agricoles et aux producteurs.": "وهو موجه لطلبة الهندسة الزراعية ووقاية النباتات، ولتقنيي البيوت المحمية، وللمستشارين الفلاحيين وللمنتجين.",
  "cultures : maraîchage et céréales": "زراعة: خضر وحبوب",
  "maladies, ravageurs et troubles décrits": "مرضا وآفة واضطرابا موصوفا",
  "symptômes et critères à observer": "عرضا ومعيارا للملاحظة",
  "types d'agents causals": "أنواع من العوامل المسببة",
  "Comment ça marche, en 3 étapes": "كيف يعمل، في 3 مراحل",
  "Choisissez la culture": "اختر الزراعة",
  "Tomate, pomme de terre, concombre, melon, laitue, oignon… sélectionnez la culture observée.": "الطماطم، البطاطس، الخيار، البطيخ، الخس، البصل… اختر الزراعة المعنية.",
  "Cochez les symptômes": "حدد الأعراض",
  "Classés par organe : feuilles, plante entière, tige et collet, fruits, racines et bulbes.": "مصنفة حسب العضو: الأوراق، النبات كاملا، الساق والعنق، الثمار، الجذور والأبصال.",
  "Lisez le diagnostic": "اقرأ التشخيص",
  "Les maladies sont classées de la plus probable à la moins probable, avec le nombre de symptômes concordants.": "ترتب الأمراض من الأكثر احتمالا إلى الأقل احتمالا، مع عدد الأعراض المتطابقة.",
  "Dans chaque fiche maladie": "في كل بطاقة",
  "L'agent causal": "العامل المسبب",
  ": nom scientifique du champignon, de la bactérie, du virus ou du nématode.": ": الاسم العلمي للفطر أو البكتيريا أو الفيروس أو النيماتودا أو الآفة.",
  "Les symptômes caractéristiques": "الأعراض المميزة",
  ", avec ceux que vous avez cochés mis en évidence.": "، مع إبراز الأعراض التي حددتها.",
  "Les conditions favorables": "الظروف الملائمة",
  ": température, humidité, pratiques culturales.": ": الحرارة، الرطوبة، الممارسات الزراعية.",
  "Les moyens de lutte": "وسائل المكافحة",
  ": prophylaxie, variétés résistantes, lutte biologique et familles de produits.": ": الوقاية، الأصناف المقاومة، المكافحة الحيوية وعائلات المبيدات.",
  "Les types d'agents": "أنواع العوامل",
  "Champignon / Oomycète": "فطر / أوميسيت", "Bactérie": "بكتيريا", "Virus": "فيروس", "Nématode": "نيماتودا", "Ravageur": "آفة (حشرة، أكاروس، حيوان)", "Trouble abiotique": "اضطراب غير حيوي",
  "mildious, oïdiums, fusarioses, pourriture grise…": "البياض الزغبي، البياض الدقيقي، الذبول الفيوزاري، العفن الرمادي…",
  "chancre bactérien, gales, jambe noire…": "التقرح البكتيري، الجرب، الساق السوداء…",
  "TYLCV, ToBRFV, mosaïques, maladie bronzée…": "TYLCV، ToBRFV، الموزاييك، الذبول المتبقع…",
  "nématodes à galles, nématode des tiges…": "نيماتودا تعقد الجذور، نيماتودا الساق…",
  "Tuta absoluta, aleurodes, thrips, pucerons, acariens, noctuelles…": "توتا أبسولوتا، الذبابة البيضاء، التربس، المن، العناكب، النوكتويدات…",
  "carences, salinité, chaleur, vent chaud, herbicides, coup de soleil…": "النقص العنصري، الملوحة، الحرارة، الرياح الحارة، مبيدات الأعشاب، لفحة الشمس…",
  "Adapté aux zones chaudes du Sahel": "مكيف مع المناطق الحارة في الساحل",
  "Les fiches tiennent compte des trois saisons sahéliennes : la même culture ne rencontre pas les mêmes problèmes selon la période de plantation.": "تراعي البطاقات المواسم الساحلية الثلاثة: لا تواجه نفس الزراعة نفس المشاكل حسب فترة الغرس.",
  "Saison fraîche": "الموسم البارد",
  "Novembre à février": "من نوفمبر إلى فبراير",
  "Principale saison maraîchère. Nuits fraîches et rosée : mildious, pourriture grise, sclérotiniose, oïdium.": "الموسم الرئيسي لزراعة الخضر. ليال باردة وندى: البياض الزغبي، العفن الرمادي، العفن الأبيض، البياض الدقيقي.",
  "Saison chaude et sèche": "الموسم الحار والجاف",
  "Mars à juin": "من مارس إلى يونيو",
  "Plus de 40 °C, vent chaud (harmattan) : coulure des fleurs, aleurodes et virus, acariens, nématodes, pourriture charbonneuse, salinité.": "أكثر من 40 °م، رياح حارة (الهرمتان): تساقط الأزهار، الذبابة البيضاء والفيروسات، العناكب، النيماتودا، العفن الفحمي، الملوحة.",
  "Hivernage": "موسم الأمطار",
  "Juillet à octobre": "من يوليو إلى أكتوبر",
  "Pluies, chaleur humide : Sclerotium rolfsii, flétrissement bactérien, mouches des fruits, maladies des pépinières, criquets.": "أمطار وحرارة رطبة: Sclerotium rolfsii، الذبول البكتيري، ذباب الثمار، أمراض المشاتل، الجراد.",
  "Les cultures couvertes": "الزراعات المشمولة",
  "Plante parasite": "نبات طفيلي",
  "striga du niébé, plantes qui vivent sur les racines": "ستريغا اللوبيا، نباتات تعيش على الجذور",
  "Tomate · Pomme de terre · Poivron et piment · Aubergine · Concombre · Courgette · Melon · Pastèque · Laitue · Oignon · Ail · Carotte · Haricot vert · Fraisier · Chou · Gombo · Niébé · Patate douce · Riz · Mil · Sorgho · Maïs": "الطماطم · البطاطس · الفلفل · الباذنجان · الخيار · الكوسة · البطيخ الأصفر · البطيخ الأحمر · الخس · البصل · الثوم · الجزر · الفاصوليا الخضراء · الفراولة · الكرنب · البامية · اللوبيا (النيبي) · البطاطا الحلوة · الأرز · الدخن · الذرة الرفيعة · الذرة",
  "Bon à savoir": "معلومة مفيدة",
  "Le guide oriente le diagnostic mais ne remplace pas une analyse de laboratoire. Plusieurs maladies peuvent coexister, et des carences, des ravageurs ou un stress peuvent donner des symptômes proches. Utilisez uniquement des produits homologués pour la culture.": "يوجه الدليل التشخيص لكنه لا يعوض التحليل المخبري. قد تجتمع عدة أمراض، وقد يعطي النقص العنصري أو الآفات أو الإجهاد أعراضا متشابهة. لا تستعمل إلا المبيدات المرخصة للزراعة المعنية.",
  "Accès au guide": "الولوج إلى الدليل",
  "L'accès est réservé. Envoyez une demande avec votre nom, votre établissement et le motif : l'administrateur l'examine et vous donne l'accès. Vous vous connectez ensuite avec votre e-mail et votre mot de passe.": "الولوج محصور. أرسل طلبا يتضمن اسمك ومؤسستك وسبب الطلب: يدرسه المسؤول ويمنحك الولوج. بعد ذلك تسجل الدخول ببريدك الإلكتروني وكلمة المرور.",
  "J'ai déjà un accès : se connecter": "لدي ولوج: تسجيل الدخول",
  "Commencer le diagnostic": "بدء التشخيص",
  "Guide réalisé par Hannani Cheikh et Abderrakib Zahid.": "دليل من إنجاز حناني الشيخ وعبد الرقيب زاهد.",
  "Crédits photos (Wikimedia Commons, Bugwood)": "مصادر الصور (Wikimedia Commons، Bugwood)",
  "Guide d'aide au diagnostic : il oriente l'observation mais ne remplace pas une analyse de laboratoire. Utilisez uniquement des produits phytosanitaires homologués pour la culture et respectez les doses et délais avant récolte.": "دليل للمساعدة على التشخيص: يوجه الملاحظة لكنه لا يعوض التحليل المخبري. لا تستعمل إلا المبيدات المرخصة للزراعة المعنية واحترم الجرعات والآجال قبل الجني.",
};
// Textes qui contiennent une valeur variable (nombre, nom, adresse…).
const P = [
  [/^(\d+) symptômes? concordants?$/, "الأعراض المتطابقة: $1"],
  [/^(\d+) fiches \(maladies, ravageurs, troubles\)$/, "$1 بطاقة (أمراض، آفات، اضطرابات)"],
  [/^(\d+) maladies, ravageurs et troubles répertoriés pour cette culture\. .*$/, "$1 بطاقة (أمراض وآفات واضطرابات) لهذه الزراعة. ابدأ بالتوزيع في الحقل: فهو يميز غالبا الاضطراب غير الحيوي (نقص عنصري، ملوحة، برد، معالجة) عن المرض."],
  [/^Fiches : (.+)$/, "بطاقات $1"],
  [/^Autres fiches de la culture \((\d+)\)$/, "بطاقات أخرى لهذه الزراعة ($1)"],
  [/^Fiches correspondantes \((\d+)\)$/, "البطاقات المطابقة ($1)"],
  [/^Voir le diagnostic \((\d+) symptômes? cochés?\)$/, "عرض التشخيص (الأعراض المحددة: $1)"],
  [/^Vous êtes connecté avec (.+)\. Complétez votre demande : .*$/, "أنت متصل بالحساب $1. أكمل طلبك: سيقبله المسؤول أو يرفضه."],
  [/^Votre demande d'accès est en attente de validation par l'administrateur\. .* avec (.+)\.$/, "طلب الولوج الخاص بك في انتظار مصادقة المسؤول. ستفتح هذه الصفحة تلقائيا بمجرد منح الولوج؛ ويمكنك أيضا العودة لاحقا وتسجيل الدخول بالحساب $1."],
  [/^Voir une photo : (.+)$/, "عرض صورة: $1"],
  [/^(.+) : photo de référence$/, "$1: صورة مرجعية"],
  [/^(.+) : photo validée$/, "$1: صورة ميدانية مصادق عليها"],
  [/^Photo envoyée : (.*)$/, "الصورة المرسلة: $1"],
  [/^Photo de terrain validée(.*)$/, "صورة ميدانية مصادق عليها$1"],
  [/^Avis de l'expert · (.+)$/, "رأي الخبير · $1"],
  [/^Une erreur est survenue\. Réessayez\. \(code : (.+)\)$/, "حدث خطأ. أعد المحاولة. (الرمز: $1)"],
  [/^L'envoi a échoué\. (.*)$/, (m, r) => "فشل الإرسال. " + (tr(r) ?? r)],
  [/^(.*), ([^,]*)usage pédagogique(.*)$/, "$1، $2للاستعمال التعليمي$3"],
  [/^(.*), recadrée(.*)$/, "$1، صورة مقصوصة$2"],
  [/^(.+) :$/, (m, r) => T[r] ? T[r] + ":" : null],
];
function tr(s) {
  if (T[s]) return T[s];
  for (const [re, to] of P) {
    const m = s.match(re); if (!m) continue;
    const r = typeof to === "function" ? to(...m) : s.replace(re, to);
    if (r) return r;
  }
  return null;
}
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "INPUT"]);
function node(n) {
  if (n.nodeType === 3) {
    const p = n.parentNode; if (!p || SKIP.has(p.nodeName)) return;
    const v = n.nodeValue, t = v.trim(); if (!t || !/[A-Za-zÀ-ÿ]/.test(t)) return;
    const r = tr(t); if (r && r !== t) n.nodeValue = v.replace(t, r);
    return;
  }
  if (n.nodeType !== 1) return;
  for (const a of ["placeholder", "aria-label", "alt", "title", "data-l"]) {
    const v = n.getAttribute(a); if (v) { const r = tr(v.trim()); if (r && r !== v) n.setAttribute(a, r); }
  }
  if (SKIP.has(n.nodeName)) return;
  for (const c of n.childNodes) node(c);
}
export function startI18n() {
  if (!AR) return;
  document.documentElement.lang = "ar"; document.documentElement.dir = "rtl";
  document.title = T["Guide pratique de diagnostic des maladies"];
  node(document.body);
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === "characterData") node(m.target);
      else if (m.type === "attributes") node(m.target);
      else m.addedNodes.forEach(node);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "alt", "title", "data-l"] });
}
