/* Shared bilingual auction UI. Vehicle/customer values are not substring-translated. */
(()=>{
const phrases={
  "Multi-Auction Pre-Bid Platform": "Plateforme de pré-enchères multi-maisons",
  "How it works": "Comment ça marche",
  "My Bids": "Mes enchères",
  "Client login": "Connexion client",
  "Language": "Langue",
  "KOREAN AUCTION MARKETPLACE": "MARCHÉ DES ENCHÈRES AUTOMOBILES CORÉEN",
  "Find your next car with confidence.": "Trouvez votre prochaine voiture en toute confiance.",
  "Browse vehicles across Korea's major auction houses. Review your costs before you request bidding access.": "Parcourez les véhicules des principales maisons de vente aux enchères de Corée. Consultez vos coûts avant de demander l'accès aux enchères.",
  "All auctions": "Toutes les enchères",
  "Others": "Autres",
  "Domestic": "Coréennes",
  "Imported": "Importées",
  "Brand": "Marque",
  "Car name": "Modèle",
  "Specificity": "Version",
  "Choose a brand, then a car name and specificity.": "Choisissez une marque, puis un modèle et une version.",
  "No vehicles in this category.": "Aucun véhicule dans cette catégorie.",
  "Choose a brand first.": "Sélectionnez d’abord une marque.",
  "No car names found.": "Aucun modèle trouvé.",
  "Choose brand": "Choisissez une marque",
  "Choose a car name first.": "Sélectionnez d’abord un modèle.",
  "No specificities found.": "Aucune version trouvée.",
  "Clear vehicle selection": "Effacer la sélection du véhicule",
  "brands": "marques",
  "models": "modèles",
  "options": "options",
  "Previous photo": "Photo précédente",
  "Next photo": "Photo suivante",
  "Choose one or more generations and trims": "Choisissez une ou plusieurs générations et finitions",
  "Choose a brand": "Choisir une marque",
  "All brands": "Toutes les marques",
  "Select a brand first": "Sélectionnez d'abord une marque",
  "Model": "Modèle",
  "All models": "Tous les modèles",
  "A clear route to your next car": "Un parcours clair vers votre prochaine voiture",
  "See all steps and fees": "Voir toutes les étapes et les frais",
  "Choose a vehicle": "Choisir un véhicule",
  "Compare listings and reports": "Comparer les annonces et les rapports",
  "Review your total": "Consulter le coût total",
  "See fees before you bid": "Voir les frais avant d'enchérir",
  "Request access": "Demander l'accès",
  "Admin confirms activation": "L'administrateur confirme l'activation",
  "Show filters": "Afficher les filtres",
  "Hide filters": "Masquer les filtres",
  "Filter vehicles": "Filtrer les véhicules",
  "Year": "Année",
  "All years": "Toutes les années",
  "Fuel": "Carburant",
  "All fuel": "Tous les carburants",
  "Gasoline": "Essence",
  "Hybrid": "Hybride",
  "Price (USD)": "Prix (USD)",
  "Min": "Min",
  "Max": "Max",
  "Mileage": "Kilométrage",
  "Any mileage": "Tout kilométrage",
  "Under 50,000 km": "Moins de 50 000 km",
  "Under 100,000 km": "Moins de 100 000 km",
  "Under 150,000 km": "Moins de 150 000 km",
  "Under 200,000 km": "Moins de 200 000 km",
  "Transmission": "Transmission",
  "Automatic": "Automatique",
  "Manual": "Manuelle",
  "Driving system": "Type de traction",
  "Inspection": "Inspection",
  "Inspection report available": "Rapport d'inspection disponible",
  "Reset": "Réinitialiser",
  "Apply": "Appliquer",
  "vehicles found": "véhicules trouvés",
  "Sort by": "Trier par",
  "Auction closing soon": "Clôture imminente",
  "Starting price: low to high": "Prix de départ : croissant",
  "Starting price: high to low": "Prix de départ : décroissant",
  "Newest year": "Année la plus récente",
  "Lowest mileage": "Kilométrage le plus faible",
  "A few steps from your next car": "Quelques étapes vous séparent de votre prochaine voiture",
  "Search": "Rechercher",
  "Browse listings and reports": "Parcourir les annonces et les rapports",
  "Estimate": "Estimer",
  "Request": "Demander",
  "Confirm & purchase": "Confirmer et acheter",
  "Demo:": "Démo :",
  "View vehicle": "Voir le véhicule",
  "View vehicle & pre-bid": "Voir le véhicule et pré-enchérir",
  "Sample preview": "Aperçu de démonstration",
  "Demo listing": "Annonce de démonstration",
  "Illustrative photo": "Photo illustrative",
  "Loading deadline…": "Chargement de la date limite…",
  "Loading bidding availability…": "Chargement de la disponibilité des enchères…",
  "Bidding deadline:": "Date limite des enchères :",
  "Starting price · USD": "Prix de départ · USD",
  "BEST CAR STAR starting price": "Prix de départ BEST CAR STAR",
  "No vehicles match these filters.": "Aucun véhicule ne correspond à ces filtres.",
  "Previous": "Précédent",
  "Next": "Suivant",
  "Page": "Page",
  "Vehicle details could not load. Please close and reopen to retry.": "Les détails du véhicule n'ont pas pu être chargés. Fermez puis rouvrez pour réessayer.",
  "Loading vehicle details…": "Chargement des détails du véhicule…",
  "Bid & Cost": "Enchère et coûts",
  "Starting price:": "Prix de départ :",
  "Imported catalogue preview. Bid submission is not enabled for these sample records.": "Aperçu du catalogue importé. L'envoi d'une enchère n'est pas activé pour ces exemples.",
  "Sample preview · bidding unavailable": "Aperçu de démonstration · enchères indisponibles",
  "Vehicle ID:": "Identifiant du véhicule :",
  "Inspection and equipment details": "Détails de l'inspection et des équipements",
  "Original vehicle listing": "Annonce originale du véhicule",
  "Vehicle bid limit": "Limite d'enchère du véhicule",
  "Your Maximum Bid": "Votre enchère maximale",
  "This is the maximum amount BEST CAR STAR may bid for the vehicle itself at the Korean auction. It does not include transport, handling, auction-house fees or export shipping.": "Il s'agit du montant maximal que BEST CAR STAR peut enchérir pour le véhicule lors de la vente aux enchères en Corée. Ce montant ne comprend pas le transport, la manutention, les frais de la maison de vente ni l'expédition à l'exportation.",
  "Expected purchase cost": "Coût d'achat estimé",
  "Estimated subtotal": "Sous-total estimé",
  "Maximum vehicle bid + auction-house fee + inland transport + BEST CAR STAR handling. Export shipping and unconfirmed charges are not included.": "Enchère maximale + frais de vente + transport intérieur + frais de gestion BEST CAR STAR. L'expédition à l'exportation et les frais non confirmés ne sont pas inclus.",
  "Auction-house fee": "Frais de la maison de vente",
  "(standard, VAT included)": "(standard, TVA incluse)",
  "Inland transport": "Transport intérieur",
  "BEST CAR STAR handling": "Frais de gestion BEST CAR STAR",
  "Set Your Maximum Bid": "Définir votre enchère maximale",
  "Review Demo Pre-Bid": "Vérifier la pré-enchère de démonstration",
  "Changing your maximum bid updates both amounts above immediately. The bid limit is vehicle-only; the estimated purchase total adds the auction-house fee, inland transport and BEST CAR STAR handling.": "La modification de votre enchère maximale met immédiatement à jour les deux montants ci-dessus. La limite concerne le véhicule seul ; le coût estimé inclut les frais de vente, le transport intérieur et les frais de gestion BEST CAR STAR.",
  "Request bidding access · WhatsApp": "Demander l'accès aux enchères · WhatsApp",
  "Drive": "Traction",
  "Engine": "Moteur",
  "Seats": "Places",
  "Color": "Couleur",
  "Condition grade": "Évaluation de l'état",
  "Vehicle condition": "État du véhicule",
  "Available": "Disponible",
  "Pending": "En attente",
  "Accident / repair summary": "Résumé des accidents et réparations",
  "Internal prototype data": "Données internes du prototype",
  "Auction house:": "Maison de vente :",
  "Internal lot:": "Numéro de lot interne :",
  "Customer starting price:": "Prix de départ client :",
  "Actual Korean auction starting price:": "Prix de départ réel de l'enchère coréenne :",
  "hidden": "masqué",
  "Live Korean auction:": "Enchère coréenne en direct :",
  "handled only by BEST CAR STAR": "gérée uniquement par BEST CAR STAR",
  "Bidding is temporarily unavailable. You can still browse the demo vehicles.": "Les enchères sont temporairement indisponibles. Vous pouvez toujours consulter les véhicules de démonstration.",
  "Auction closed": "Enchères clôturées",
  "Deadline unavailable": "Date limite indisponible",
  "Bidding closed": "Enchères clôturées",
  "Deadline:": "Date limite :",
  "Demo ·": "Démo ·"
};
Object.assign(phrases,{
 'DEMO AUCTIONS — saved bids are practice only · no purchase commitment':'ENCHÈRES DE DÉMONSTRATION — entraînement uniquement · aucun engagement d’achat',
 'DEMO AUCTIONS · Saved bids are for practice only. No purchase commitment.':'ENCHÈRES DE DÉMONSTRATION · Entraînement uniquement. Aucun engagement d’achat.',
 'DEMO AUCTIONS · Practice bids only. No purchase commitment.':'ENCHÈRES DE DÉMONSTRATION · Entraînement uniquement. Aucun engagement d’achat.',
 'Current listings are demos · No purchase commitment or payment for demo bids.':'Les annonces actuelles sont des démonstrations · aucun engagement ni paiement.',
 'Client login — BEST CAR STAR':'Connexion client — BEST CAR STAR','My Bids — BEST CAR STAR':'Mes enchères — BEST CAR STAR','Auction administration — BEST CAR STAR':'Administration des enchères — BEST CAR STAR','How it works — BEST CAR STAR':'Comment ça marche — BEST CAR STAR','BEST CAR STAR — Multi Auction':'BEST CAR STAR — Enchères automobiles','Client auction portal':'Portail client des enchères','Auction administration':'Administration des enchères','Browse vehicles':'Parcourir les véhicules','My account':'Mon compte',
 'Your private auction account':'Votre compte privé','Your next vehicle.':'Votre prochain véhicule.','Your maximum bid.':'Votre enchère maximale.',
 'Browse selected vehicles from Korea’s major auction houses. Set your limit and manage your pre-bids in one place.':'Parcourez les véhicules des grandes maisons de vente coréennes. Fixez votre limite et gérez vos pré-enchères au même endroit.',
 'Your bids stay private from other clients':'Vos enchères restent confidentielles','Update your limit before bidding closes':'Modifiez votre limite avant la clôture','BEST CAR STAR handles the Korean auction':'BEST CAR STAR gère la vente aux enchères en Corée',
 'Signed in as':'Connecté en tant que','Continue':'Continuer','Use another account':'Utiliser un autre compte','Log in':'Se connecter','Create account':'Créer un compte','Welcome back':'Bienvenue',
 'Log in to save your maximum bids and follow them here.':'Connectez-vous pour enregistrer et suivre vos enchères maximales.',
 'Create your client account':'Créer votre compte client','Reset your password':'Réinitialiser votre mot de passe','Choose a new password':'Choisir un nouveau mot de passe','Send reset email':'Envoyer le lien de réinitialisation','Save new password':'Enregistrer le nouveau mot de passe',
 'We will send a link to your email address.':'Nous enverrons un lien à votre adresse e-mail.','Use at least 8 characters.':'Utilisez au moins 8 caractères.','Confirm your email before placing a pre-bid.':'Confirmez votre adresse e-mail avant de soumettre une pré-enchère.',
 'Full name':'Nom complet','Company (optional)':'Société (facultatif)','Phone / WhatsApp (optional)':'Téléphone / WhatsApp (facultatif)','Email address':'Adresse e-mail','Email':'E-mail','Password':'Mot de passe','Forgot password?':'Mot de passe oublié ?',
 'Accounts and bids are private. Only BEST CAR STAR’s authorized administrators can review all client bids.':'Les comptes et enchères sont privés. Seuls les administrateurs autorisés de BEST CAR STAR peuvent consulter toutes les enchères des clients.',
 'BEST CAR STAR · Your maximum bid covers the vehicle only. Auction fees, inland transport and handling are shown separately on the vehicle page.':'BEST CAR STAR · Votre enchère maximale couvre uniquement le véhicule. Les frais de vente, de transport intérieur et de gestion sont indiqués séparément.',
 'Log out':'Se déconnecter','Checking your session…':'Vérification de votre session…','Refresh bids':'Actualiser les enchères','Checking bidding privileges…':'Vérification de l’autorisation d’enchérir…',
 'Payments are arranged externally with the admin on WhatsApp. Admin activation is required before bidding. Demo listings do not require an actual payment.':'Les paiements sont convenus avec l’administrateur via WhatsApp. Une autorisation est nécessaire pour enchérir. Aucun paiement réel pour les démonstrations.',
 'Bidding access':'Accès aux enchères','Request access · WhatsApp':'Demander l’accès · WhatsApp','Saved':'Enregistrés','Saved vehicles':'Véhicules enregistrés','Saved Vehicles':'Véhicules enregistrés','Won Vehicles':'Véhicules remportés',
 'bids · private to you and BEST CAR STAR':'enchères · accessibles uniquement à vous et à BEST CAR STAR','Loading your bids…':'Chargement de vos enchères…','Top':'Haut','Back to top':'Retour en haut',
 'View website':'Voir le site','Private workspace':'Espace privé','Auction overview':'Vue d’ensemble des enchères','Auction Overview':'Vue d’ensemble des enchères','Clients and their confidential maximum bids, in one place.':'Gérez les clients et leurs enchères maximales confidentielles au même endroit.','Refresh data':'Actualiser les données',
 'Checking administrator access…':'Vérification des droits administrateur…','Administrator login':'Connexion administrateur','Use your authorized auction account.':'Utilisez votre compte administrateur autorisé.',
 'Admin WhatsApp':'WhatsApp administrateur','WhatsApp number, including country code':'Numéro WhatsApp avec indicatif pays','Save WhatsApp number':'Enregistrer le numéro WhatsApp','Save':'Enregistrer',
 'All bids summary':'Récapitulatif de toutes les enchères','All Bids Summary':'Récapitulatif de toutes les enchères','Highest maximum bid for every vehicle with bids. Equal highest bids show all tied clients.':'Enchère maximale la plus élevée pour chaque véhicule. Les clients à égalité sont tous affichés.',
 'Bids by vehicle':'Enchères par véhicule','Bids by Vehicle':'Enchères par véhicule','Clients & bidding access':'Clients et accès aux enchères','Clients & Bidding Access':'Clients et accès aux enchères','Search vehicles, clients or company':'Rechercher un véhicule, un client ou une société','Search by vehicle ID, name, or client…':'Rechercher par identifiant, nom ou client…','Auction house':'Maison de vente','Auction type':'Type d’enchère','All types':'Tous les types','Demo only':'Démonstrations uniquement','Real only':'Enchères réelles uniquement',
 'BEST CAR STAR · Maximum bids are confidential. Amounts are in USD and cover the vehicle only. Times are in KST.':'BEST CAR STAR · Les enchères maximales sont confidentielles. Les montants en USD couvrent le véhicule seul. Heures en KST.',
 'Choose a vehicle, review your budget and request bidding access from BEST CAR STAR.':'Choisissez un véhicule, consultez votre budget et demandez l’accès aux enchères auprès de BEST CAR STAR.',
 '1. Choose a vehicle':'1. Choisir un véhicule','Browse listings and inspection details.':'Consultez les annonces et les rapports d’inspection.','2. Set your maximum':'2. Fixer votre maximum','Pick your vehicle-only bid in USD.':'Fixez votre enchère en USD pour le véhicule seul.','3. Review the costs':'3. Consulter les coûts','Check house fees, transport and handling.':'Consultez les frais de vente, de transport et de gestion.','4. Request access':'4. Demander l’accès','Confirm deposit terms with the admin.':'Confirmez les conditions de dépôt avec l’administrateur.',
 '1. Currency and your maximum':'1. Devise et enchère maximale','All bids and estimated costs are shown in':'Toutes les enchères et les estimations sont exprimées en','. Your maximum bid covers the vehicle only. Auction fees, inland transport and handling are shown separately on the vehicle page.':'. Votre enchère maximale ne couvre que le véhicule. Les frais de vente, de transport intérieur et de gestion sont indiqués séparément sur la fiche du véhicule.',
 'Korean auction prices are converted to USD using the exchange rate shown after the auction-fee tables.':'Les prix des enchères coréennes sont convertis en USD au taux de change indiqué après les tableaux de frais.',
 '2. Fees and total cost':'2. Frais et coût total','Your estimated subtotal includes the vehicle bid, auction-house fee, inland transport and':'Le sous-total estimé comprend l’enchère du véhicule, les frais de vente, le transport intérieur et les','BEST CAR STAR handling service.':'frais de gestion BEST CAR STAR.',
 'Export shipping, insurance, loading and destination charges are confirmed separately with the admin. The estimate is not a final invoice.':'Le transport maritime, l’assurance, le chargement et les frais à destination sont confirmés séparément avec l’administrateur. L’estimation ne constitue pas une facture définitive.',
 'Auction-house fees':'Frais des maisons de vente','These tables show the rules used by the website calculator. Percentage fees use the vehicle purchase price; estimates use your maximum bid. USD fee estimates are rounded up to the next $5. Final charges are confirmed before purchase.':'Ces tableaux présentent les règles du calculateur. Les frais en pourcentage sont calculés sur le prix d’achat ; les estimations utilisent votre enchère maximale. Les frais estimés en USD sont arrondis au multiple de 5 USD supérieur. Les frais définitifs sont confirmés avant l’achat.',
 'Loading fee tables…':'Chargement des tableaux de frais…','Loading exchange rate…':'Chargement du taux de change…','Loading transport table…':'Chargement du tableau de transport…','Other costs':'Autres frais','Item':'Poste','Admin quotation':'Devis de l’administrateur','Shipping, insurance, loading, export documents and destination charges':'Transport maritime, assurance, chargement, documents d’exportation et frais à destination',
 'Example calculation':'Exemple de calcul','For a':'Pour une','$10,000 vehicle bid at':'enchère de 10 000 USD chez',', with the vehicle located in':', pour un véhicule situé à','Loading example…':'Chargement de l’exemple…','Shipping, insurance, loading and destination charges are additional and confirmed separately with the admin.':'Le transport maritime, l’assurance, le chargement et les frais à destination s’ajoutent et sont confirmés séparément avec l’administrateur.',
 '3. Deposits and payment':'3. Dépôt et paiement','This website does not collect or process payments.':'Ce site ne collecte ni ne traite les paiements.','Use “Request access · WhatsApp” in your account to contact the admin for the deposit amount, payment instructions and refund conditions.':'Utilisez « Demander l’accès · WhatsApp » dans votre compte pour obtenir le montant du dépôt, les instructions de paiement et les conditions de remboursement.',
 'The admin confirms payment externally and activates your bidding privileges. Until activation, your bidding button remains grey. Creating an account or sending a message does not activate access automatically.':'L’administrateur confirme le paiement hors du site et active vos droits d’enchérir. Avant l’activation, le bouton d’enchère reste grisé. La création d’un compte ou l’envoi d’un message n’active pas automatiquement l’accès.',
 'Confirm the deposit currency, due date, credit toward the purchase, refund timing, deductions and balance-payment deadline with the admin before paying. No payment is required for demo listings.':'Avant de payer, confirmez avec l’administrateur la devise et l’échéance du dépôt, son imputation sur l’achat, les délais et retenues de remboursement ainsi que l’échéance du solde. Aucun paiement pour les démonstrations.',
 '4. What submitting a maximum bid authorizes':'4. Autorisation donnée par l’enchère maximale','For a real auction under the agreed terms, your confirmed maximum authorizes BEST CAR STAR to bid on the identified vehicle on your behalf up to your vehicle-only limit, and complete the purchase if successful.':'Pour une enchère réelle selon les conditions convenues, votre maximum confirmé autorise BEST CAR STAR à enchérir en votre nom sur le véhicule identifié jusqu’à votre limite pour le véhicule seul, puis à finaliser l’achat si l’enchère est remportée.',
 'It does not authorize exceeding your maximum, substituting another vehicle or adding undisclosed charges. A bid does not guarantee a purchase. If successful, you must pay according to the terms agreed before submission; a separate approval after winning is not assumed.':'Il n’autorise pas le dépassement de votre maximum, la substitution d’un autre véhicule ou l’ajout de frais non annoncés. Une enchère ne garantit pas un achat. En cas de succès, vous devez payer selon les conditions convenues avant l’enchère ; aucune approbation distincte après le gain n’est présumée.',
 'Demo bids are practice only and do not authorize a purchase.':'Les enchères de démonstration servent uniquement à l’entraînement et n’autorisent aucun achat.',
 '5. Changes, withdrawal and deadlines':'5. Modifications, retrait et dates limites','Review your maximum before confirming. You may edit or withdraw your bid in':'Vérifiez votre maximum avant de confirmer. Vous pouvez modifier ou retirer votre enchère dans','before the displayed bidding deadline. Each change requires confirmation.':'avant la date limite affichée. Chaque modification exige une confirmation.',
 'At the deadline, editing and withdrawal close. The website deadline may be earlier than the auction-house deadline so BEST CAR STAR can process your instruction.':'À l’échéance, la modification et le retrait ne sont plus possibles. La date limite du site peut précéder celle de la maison de vente pour permettre à BEST CAR STAR de traiter votre instruction.',
 'Once a bid has been submitted to the auction house, changes or cancellation depend on that auction’s rules and may no longer be possible. Contact the admin on WhatsApp immediately; a message alone does not confirm cancellation.':'Une fois l’enchère transmise à la maison de vente, la modification ou l’annulation dépend de ses règles et peut être impossible. Contactez immédiatement l’administrateur sur WhatsApp ; un message seul ne confirme pas l’annulation.',
 'Withdrawn bids remain in your history and are excluded from active bidding. Deactivating bidding privileges blocks new bids and edits; it does not automatically cancel an existing bid.':'Les enchères retirées restent dans l’historique et sont exclues des enchères actives. La désactivation des droits bloque les nouvelles enchères et modifications, sans annuler automatiquement une enchère existante.',
 'Demo preview':'Aperçu de démonstration','Sample preview':'Aperçu de démonstration','Save vehicle':'Enregistrer le véhicule','Save Vehicle':'Enregistrer le véhicule','View Vehicle':'Voir le véhicule','Remove Vehicle':'Retirer le véhicule','Vehicle Information':'Informations du véhicule','Inspection & Equipment Details':'Détails de l’inspection et des équipements','Vehicle ID':'Identifiant du véhicule','VIN':'VIN','Registration Number':'Immatriculation','Auction Date':'Date de l’enchère','Bidding Deadline':'Date limite des enchères','Bidding deadline':'Date limite des enchères','Starting Price':'Prix de départ','Starting price':'Prix de départ','Bidding closed':'Enchères clôturées','Loading deadline…':'Chargement de la date limite…','No photograph available':'Photo indisponible','Illustrative demo photo':'Photo illustrative · démo',
 'Vehicle bid':'Enchère du véhicule','Your maximum vehicle bid (USD)':'Votre enchère maximale (USD)','Enter an amount to estimate':'Saisir un montant à estimer','Estimated subtotal including charges':'Sous-total estimé avec frais','Inland transport (estimate)':'Transport intérieur (estimation)','Submit bid / request approval':'Soumettre une enchère / demander l’autorisation','Submit bid · approval required':'Soumettre une enchère · autorisation requise','Submit Bid':'Soumettre une enchère','Request Approval':'Demander l’autorisation',
 'Export shipping and unconfirmed charges are not included. Inland transport uses the existing location estimate.':'Le transport maritime et les frais non confirmés ne sont pas inclus. Le transport intérieur utilise l’estimation du lieu existante.','You can calculate costs before admin approval. These imported sample records do not accept bids yet.':'Vous pouvez calculer les frais avant l’autorisation. Ces annonces importées ne prennent pas encore d’enchères.','Enter a valid vehicle bid amount to continue.':'Saisissez une enchère valide pour continuer.','Account service unavailable. Please refresh and try again.':'Service de compte indisponible. Actualisez la page et réessayez.',
 'Vehicle price':'Prix du véhicule','Vehicle price (USD equivalent)':'Prix du véhicule (équivalent USD)','Calculation':'Calcul','Fee (USD)':'Frais (USD)','Vehicle type':'Type de véhicule','Standard fee (USD, VAT included)':'Frais standard (USD, TVA incluse)','All prices':'Tous les prix','All vehicles':'Tous les véhicules','Korean light car (경차)':'Petite voiture coréenne (경차)','Regular car':'Voiture standard','Vehicle region':'Région du véhicule','Transport (USD)':'Transport (USD)','Other / location not provided':'Autre / lieu non indiqué','Auction-house fee (2.2%)':'Frais de vente (2,2 %)','Inland transport · Incheon':'Transport intérieur · Incheon','BEST CAR STAR handling service':'Frais de gestion BEST CAR STAR',
 'Close':'Fermer','Previous photo':'Photo précédente','Next photo':'Photo suivante','Vehicle pages':'Pages de véhicules','Vehicle filter':'Filtre de véhicules','Brand origin':'Origine de la marque','Bidding process':'Processus d’enchère','Your vehicles':'Vos véhicules','Bidding unavailable':'Enchères indisponibles','Inspection report':'Rapport d’inspection','Vehicle details could not load. Close and reopen to retry.':'Impossible de charger les détails. Fermez et rouvrez pour réessayer.','Kolon catalogue could not load. Please refresh to retry.':'Impossible de charger le catalogue Kolon. Actualisez la page.','Autobell listings could not load. Please refresh to retry.':'Impossible de charger le catalogue Autobell. Actualisez la page.'
});
let language='en';
try{language=localStorage.getItem('bcsLang')==='fr'?'fr':'en';}catch{}
document.documentElement.lang=language;
const fr=language==='fr', locale=fr?'fr-FR':'en-US';
const t=(en,french)=>fr?(french??phrases[en]??en):en;
const esc=s=>String(s??'N:A').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const has=x=>x!==null&&x!==undefined&&String(x).trim()!==''&&!/^(n[:/]?a|null|undefined|none|not provided|not specified|unknown|—|-)$/i.test(String(x).trim());
const positive=x=>has(x)&&Number.isFinite(Number(x))&&Number(x)>0;
const numeric=(value,max=0)=>has(value)&&Number.isFinite(Number(value))?Number(value).toLocaleString(locale,{maximumFractionDigits:max}):'N:A';
const usd=(value,decimals=0)=>!has(value)||!Number.isFinite(Number(value))?'N:A':new Intl.NumberFormat(locale,{style:'currency',currency:'USD',currencyDisplay:fr?'narrowSymbol':'symbol',minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(Number(value));
const kst=value=>{if(!has(value)||!Number.isFinite(Date.parse(value)))return 'N:A';let s=new Intl.DateTimeFormat(locale,{timeZone:'Asia/Seoul',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:!fr}).format(new Date(value));if(!fr)s=s.replace(' at ',', ');return s+' (KST)';};
const localDate=value=>has(value)&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat(locale,{timeZone:'Asia/Seoul',year:'numeric',month:'short',day:'numeric'}).format(new Date(value)):'N:A';
const paths={
 car:'<path d="M5 17H3v-5l2-3 2-4h10l2 4 2 3v5h-2M5 17h14M5 17v2m14-2v2M5 10h14M7 14h2m6 0h2"/>',
 trophy:'<path d="M8 3h8v5a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 1v6m-4 3h8m-6-3h4"/>',
 archive:'<path d="M3 5h18v4H3zM5 9v11h14V9m-10 4h6m-6-8V3h6v2"/>',
 restore:'<path d="M3 11a9 9 0 1 1 2 7m-2-7V4m0 7h7m2-4v5l4 2"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
 heart:'<path d="M20.8 8.6c0 3.1-3.5 6-8.8 10.3C6.7 14.6 3.2 11.7 3.2 8.6a4.5 4.5 0 0 1 8.8-1.2 4.5 4.5 0 0 1 8.8 1.2Z"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 cross:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
 question:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3h.01"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
 gauge:'<path d="M3 17a9 9 0 1 1 18 0H3Zm9-3 4-5"/><circle cx="12" cy="14" r="1"/>',
 fuel:'<rect x="3" y="4" width="10" height="16" rx="1"/><path d="M3 10h10m0 6h3v-4l3-3 2 2v7a2 2 0 0 1-4 0v-3"/>',
 gear:'<path d="M6 4v16m6-16v16m6-16v16M6 12h12"/><circle cx="6" cy="5" r="1"/><circle cx="18" cy="19" r="1"/>',
 shield:'<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z M8 12l3 3 5-5"/>',
 tools:'<path d="m3 21 8-9m3 2 7-8-3-3-2 5-3-1 1-5-5 3 1 5m2 5 6 6"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
 chart:'<path d="M4 20V4m0 16h17M8 17v-5m5 5V7m5 10V4"/>',
 users:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3H3m13-17a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v3"/>',
 logout:'<path d="M10 4H4v16h6m3-8h8m-4-4 4 4-4 4"/>',
 whatsapp:'<path d="M20 11.5a8 8 0 0 1-12 7l-5 1 1-5a8 8 0 1 1 16-3Z"/><path d="m8 8 2 3-1 1c1 2 2 3 4 4l1-1 3 1"/>'
};
const icon=(name,extra='')=>'<svg class="bcs-icon '+extra+'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.info)+'</svg>';
function confirmDialog({title,question,body='',confirm,kind='primary',symbol='info'}){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.className='bcs-dialog';
  dialog.innerHTML='<div class="dialog-top"><span class="dialog-symbol '+kind+'">'+icon(symbol)+'</span><h2>'+esc(title)+'</h2><button type="button" class="dialog-x" data-cancel aria-label="'+esc(t('Close'))+'">×</button></div><strong>'+esc(question)+'</strong>'+(body?'<p>'+esc(body)+'</p>':'')+'<div class="dialog-actions"><button class="button btn btn-secondary" data-cancel type="button">'+esc(t('Cancel','Annuler'))+'</button><button class="button btn '+(kind==='archive'?'archive-solid':kind==='danger'?'danger-solid':'primary btn-primary')+'" data-confirm type="button">'+icon(symbol)+esc(confirm)+'</button></div>';
  const finish=value=>{dialog.close();dialog.remove();resolve(value)};
  document.body.append(dialog);dialog.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>finish(false));dialog.querySelector('[data-confirm]').onclick=()=>finish(true);dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});dialog.showModal();
 });
}
function translateTree(root){
 if(!fr||!root)return;
 const translateNode=n=>{if(n.parentElement?.closest('script,style,[data-raw],.vehicle-title,[data-customer]'))return;const raw=n.nodeValue,trimmed=raw.trim();if(!trimmed)return;let out=phrases[trimmed];if(!out&&/^Page \d+ of \d+$/.test(trimmed))out=trimmed.replace(' of ',' sur ');if(out&&out!==trimmed)n.nodeValue=raw.replace(trimmed,out);};
 if(root.nodeType===3){translateNode(root);return;}
 if(root.nodeType!==1&&root.nodeType!==9)return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=walk.nextNode())translateNode(n);
 const attrs=el=>{if(el.closest('[data-raw],[data-customer]'))return;for(const attr of ['aria-label','title','placeholder','alt'])if(el.hasAttribute(attr)&&phrases[el.getAttribute(attr)])el.setAttribute(attr,phrases[el.getAttribute(attr)]);};
 if(root.nodeType===1)attrs(root);root.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach(attrs);
}
function init(){
 const select=document.getElementById('languageSelect');
 if(select){select.value=language;select.addEventListener('change',()=>{try{localStorage.setItem('bcsLang',select.value==='fr'?'fr':'en')}catch{}location.reload();});}
 // Some original selects lack explicit values. Preserve their source values
 // before translating their customer-facing labels.
 document.querySelectorAll('option:not([value])').forEach(o=>o.value=o.textContent);
 if(fr){translateTree(document.documentElement);const observer=new MutationObserver(rs=>{for(const record of rs)for(const node of record.addedNodes)translateTree(node)});observer.observe(document.body,{childList:true,subtree:true});}
}
window.BCSUI={t,fr,locale,esc,has,positive,numeric,usd,kst,localDate,icon,confirmDialog,translateTree};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
