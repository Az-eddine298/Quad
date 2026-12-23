const strings={}
for(const line of `
Home|Accueil|الرئيسية
Messages|Messages|الرسائل
Friends|Amis|الأصدقاء
Groups|Groupes|المجموعات
Events|Événements|الفعاليات
Notifications|Notifications|الإشعارات
Discover|Découvrir|استكشاف
Profile|Profil|الملف الشخصي
Settings|Paramètres|الإعدادات
Saved|Enregistrés|المحفوظات
Menu|Menu|القائمة
Log out|Déconnexion|تسجيل الخروج
Your campus, in one place.|Votre campus au même endroit.|جامعتك في مكان واحد
Create your account|Créer votre compte|أنشئ حسابك
Welcome back|Bon retour|مرحبًا بعودتك
Full name|Nom complet|الاسم الكامل
Email|E-mail|البريد الإلكتروني
Password|Mot de passe|كلمة المرور
Sign up|Inscription|إنشاء حساب
Log in|Connexion|دخول
Forgot password?|Mot de passe oublié ?|نسيت كلمة المرور؟
Recovery code|Code de récupération|رمز الاسترداد
New password|Nouveau mot de passe|كلمة مرور جديدة
Recover account|Récupérer le compte|استرجاع الحساب
Current password|Mot de passe actuel|كلمة المرور الحالية
Save this code offline. It works once.|Gardez ce code hors ligne. Il est à usage unique.|احتفظ بالرمز دون اتصال. يستخدم مرة واحدة.
Change password|Changer le mot de passe|تغيير كلمة المرور
Generate code|Générer le code|إنشاء رمز
Delete account|Supprimer le compte|حذف الحساب
This permanently deletes your content and groups you own.|Vos contenus et groupes créés seront supprimés définitivement.|سيتم حذف محتواك والمجموعات التي أنشأتها نهائيًا.
Account|Compte|الحساب
Appearance|Apparence|المظهر
Language and region|Langue et région|اللغة والمنطقة
Privacy and security|Confidentialité et sécurité|الخصوصية والأمان
Blocked users|Comptes bloqués|المحظورون
Active sessions|Sessions actives|الجلسات النشطة
Help and support|Aide et assistance|المساعدة والدعم
Theme|Thème|السمة
Accent|Couleur|اللون
system|Système|حسب النظام
light|Clair|فاتح
dark|Sombre|داكن
blue|Bleu|أزرق
purple|Violet|بنفسجي
green|Vert|أخضر
orange|Orange|برتقالي
Language|Langue|اللغة
Profile picture|Photo de profil|صورة الحساب
Cover photo|Couverture|صورة الغلاف
Bio|Biographie|نبذة
University|Université|الجامعة
Department|Département|القسم
Major|Filière|التخصص
Year|Année|السنة الدراسية
Location|Lieu|الموقع
Joined|Inscription|تاريخ التسجيل
Profile details|Détails du profil|معلومات الملف
Posts|Publications|المنشورات
Stories|Stories|القصص
public|Campus|الجميع
private|Private (me only)|أنا فقط
friends|Amis|الأصدقاء
Visibility|Visibilité|الخصوصية
Save changes|Enregistrer|حفظ التغييرات
Done|Terminé|تم
Close|Fermer|إغلاق
Remove|Retirer|إزالة
Delete|Supprimer|حذف
Edit|Modifier|تعديل
Share|Partager|مشاركة
Send|Envoyer|إرسال
Cancel|Annuler|إلغاء
Continue?|Continuer ?|هل تريد المتابعة؟
This device|Cet appareil|هذا الجهاز
Log out other sessions|Fermer les autres sessions|تسجيل الخروج من الجلسات الأخرى
Expires|Expire|ينتهي
Generate a recovery code in Account before you forget your password. Reports are stored locally for the operator. For help, contact the person running Quad.|Créez un code dans Compte avant de perdre votre mot de passe. Les signalements sont stockés localement. Contactez la personne qui gère Quad.|أنشئ رمز استرداد في الحساب مسبقًا. تحفظ البلاغات محليًا للمسؤول. للمساعدة تواصل مع مشغّل التطبيق.
New post|Nouvelle publication|منشور جديد
Your story|Votre story|قصتك
Visible for 24 hours|Visible pendant 24 h|تظهر لمدة 24 ساعة
What’s happening on campus?|Quoi de neuf sur le campus ?|ما الجديد في الجامعة؟
Text|Texte|النص
Photos|Photos|الصور
Photo|Photo|صورة
Document|Document|مستند
Viewers|Vues|المشاهدون
Sample|Exemple|مثال
All posts|Tout|الكل
Next|Suivant|التالي
First page|Première page|الصفحة الأولى
Save|Enregistrer|حفظ
Unsave|Retirer des favoris|إلغاء الحفظ
Pin|Épingler|تثبيت
Unpin|Désépingler|إلغاء التثبيت
Original post|Publication originale|المنشور الأصلي
Report|Signaler|إبلاغ
Reason|Motif|السبب
Like|J’aime|إعجاب
Love|J’adore|أحببته
Haha|Haha|أضحكني
Wow|Waouh|مذهل
Sad|Triste|حزين
Angry|En colère|غاضب
Comments|Commentaires|التعليقات
Reply|Répondre|رد
Replies|Réponses|الردود
Write a comment|Commenter|اكتب تعليقًا
Students|Étudiants|الطلاب
Add friend|Ajouter|إضافة صديق
Accept|Accepter|قبول
Decline|Refuser|رفض
Remove friend|Retirer des amis|إزالة الصديق
Received|Reçues|الواردة
Sent|Envoyées|المرسلة
Follow|Suivre|متابعة
Unfollow|Ne plus suivre|إلغاء المتابعة
Followers|Abonnés|المتابعون
Following|Abonnements|يتابع
Mutual friends|Amis en commun|أصدقاء مشتركون
Block|Bloquer|حظر
Unblock|Débloquer|إلغاء الحظر
Search|Rechercher|بحث
Category|Catégorie|الفئة
Nothing here yet|Rien pour le moment|لا يوجد شيء بعد
Create group|Créer un groupe|إنشاء مجموعة
Create event|Créer un événement|إنشاء فعالية
Title|Titre|العنوان
Description|Description|الوصف
Date and time|Date et heure|التاريخ والوقت
Private group|Groupe privé|مجموعة خاصة
Invite|Inviter|دعوة
Join|Rejoindre|انضمام
Leave|Quitter|مغادرة
Members|Membres|الأعضاء
admin|Administrateur|مسؤول
moderator|Modérateur|مشرف
member|Membre|عضو
invited|Invité|مدعو
attending|Participe|سأحضر
interested|Intéressé|مهتم
Group chat|Discussion du groupe|دردشة المجموعة
Message|Message|رسالة
Back|Retour|رجوع
Online|En ligne|متصل
Offline|Hors ligne|غير متصل
Typing…|Écrit…|يكتب الآن…
Read|Lu|مقروء
Attachment|Pièce jointe|مرفق
Mark all as read|Tout marquer comme lu|تحديد الكل كمقروء
Mark as read|Marquer comme lu|تحديد كمقروء
reaction|a réagi à votre publication|تفاعل مع منشورك
comment|a commenté votre publication|علق على منشورك
reply|a répondu à votre commentaire|رد على تعليقك
request|vous a envoyé une demande|أرسل طلب صداقة
accepted|a accepté votre demande|قبل طلب صداقتك
follow|vous suit|يتابعك الآن
message|a envoyé un message|أرسل رسالة
group|vous invite dans un groupe|دعاك إلى مجموعة
event|vous invite à un événement|دعاك إلى فعالية
Invalid request|Demande non valide|طلب غير صالح
Incorrect login|Identifiants incorrects|بيانات الدخول غير صحيحة
Enter a valid email|Adresse e-mail invalide|أدخل بريدًا صحيحًا
Enter your name|Saisissez votre nom|أدخل اسمك
Use 8–256 characters for your password|Utilisez 8 à 256 caractères|استخدم من 8 إلى 256 حرفًا
Email already registered or invalid selection|Adresse déjà utilisée ou choix invalide|البريد مسجل أو الخيار غير صالح
Add text or a photo|Ajoutez du texte ou une photo|أضف نصًا أو صورة
Enter a message|Écrivez un message|أدخل رسالة
Enter a comment|Écrivez un commentaire|أدخل تعليقًا
Invalid file|Fichier non valide|ملف غير صالح
Photo too large|Fichier trop volumineux|الملف كبير جدًا
Try again in a minute|Réessayez dans une minute|أعد المحاولة بعد دقيقة
Connection failed|Connexion impossible|تعذر الاتصال
Loading…|Chargement…|جار التحميل…
Campus contacts|Contacts du campus|جهات الاتصال
`.trim().split('\n')){
 const [en,fr,ar]=line.split('|')
 strings[en]={en,fr,ar}
}
strings.private.fr='Moi uniquement'
Object.entries({reaction:'reacted to your post',comment:'commented on your post',reply:'replied to your comment',request:'sent a friend request',accepted:'accepted your request',follow:'followed you',message:'sent a message',group:'invited you to a group',event:'invited you to an event'}).forEach(([k,v])=>strings[k].en=v)
let lang='en'
const t=k=>strings[k]?.[lang]||k
