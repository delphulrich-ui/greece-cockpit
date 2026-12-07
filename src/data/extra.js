// Fiches pratiques et mini-quiz par lieu. Les informations pratiques sont indicatives : horaires, tarifs et
// fermetures changent selon la saison. À vérifier sur le site officiel avant le départ.
const HH = { label: 'Billets en ligne (hhticket.gr)', url: 'https://www.hhticket.gr/' }
const ODY = { label: 'Horaires officiels (odysseus.culture.gov.gr)', url: 'https://odysseus.culture.gov.gr/' }
const MUS = { label: 'Musées archéologiques (ministère de la Culture)', url: 'https://www.archaeologicalmuseums.culture.gov.gr/' }

export const CHECK_NOTE = 'Indicatif : à vérifier avant le départ. Sites fermés le 1er mai et le dimanche de Pâques orthodoxe (2 mai 2027). Entrée gratuite annoncée pour les moins de 25 ans de l\'UE : prévoir une pièce d\'identité des enfants.'

export const practical = {
  acropole: { best: "À l'ouverture, ou en fin d'après-midi. Peu d'ombre, marbre glissant.", kids: 'Eau, chapeau, chaussures à semelle crantée. Poussettes difficiles : escaliers et pente.', access: "Entrées côté sud-est près du métro Acropoli. Billet horaire à réserver à l'avance.", link: HH },
  musee: { best: "Après l'Acropole : climatisé, bon plan en milieu de journée.", kids: 'Sol vitré sur les fouilles, café en terrasse. Photos sans flash en général autorisées.', access: 'À 5 min à pied de la station de métro Acropoli.', link: { label: 'Billets du musée (etickets.theacropolismuseum.gr)', url: 'https://etickets.theacropolismuseum.gr/' } },
  agora: { best: 'Fin de matinée ou fin de journée, jardin ombragé.', kids: 'Grands espaces pour courir, le musée de la Stoa se visite vite.', access: 'Entrée par Adrianou ou par Polygnotou, au pied de l\'Acropole.', link: HH },
  monast: { best: 'Fin de journée, quand la place s\'anime.', kids: 'Souvlaki sur place. Attention aux poches dans la foule du marché.', access: 'À pied depuis Plaka, métro Monastiraki.', link: null },
  canal: { best: "Arrêt court de 15 à 20 min. Les passages de bateaux sont irréguliers.", kids: 'Regarder vers le bas depuis le pont : prudence près du bord.', access: 'Parking près du pont, côté Péloponnèse.', link: null },
  epidaure: { best: "À l'ouverture ou en fin de journée. Pas d'ombre sur les gradins.", kids: "Test d'acoustique avec un enfant tout en haut. Gradins hauts et raides : surveiller les petits.", access: 'Parking gratuit sur place. Représentations en été seulement.', link: ODY },
  nauplie: { best: 'Promenade du front de mer et vieille ville en soirée.', kids: 'Ruelles piétonnes, glaces, jeux sur la place Syntagma.', access: 'Stationnement difficile en centre : privilégier le parking du port.', link: null },
  mycenes: { best: "À l'ouverture : très peu d'ombre sur la citadelle.", kids: 'Passage obscur de la citerne : lampe de poche utile. Sol irrégulier.', access: 'Parking sur place. Tombeau d\'Atrée à 500 m, à pied ou en voiture.', link: ODY },
  tirynthe: { best: 'Visite courte, souvent déserte : bon créneau de transition.', kids: 'Galeries voûtées à explorer, terrain à découvert.', access: 'Petit parking à l\'entrée.', link: ODY },
  palamidi: { best: 'Tôt le matin pour la montée à pied, vue dégagée.', kids: '~900 marches : montée à pied possible pour les 10 ans, retour en voiture si besoin. Pas de rambarde partout.', access: 'Route d\'accès en voiture jusqu\'en haut, parking limité.', link: ODY },
  bourtzi: { best: 'Fin de journée depuis le front de mer.', kids: 'Les bateaux ne circulent pas toujours : se renseigner sur place.', access: 'Embarcadère près du port.', link: null },
  karathona: { best: 'Après-midi ensoleillé. Eau fraîche en avril.', kids: 'Serviette, vêtements de rechange, pelle et seau. Pas de surveillance en avril.', access: 'Parking le long de la plage.', link: null },
  corinthe: { best: 'Matin. Site peu ombragé, musée climatisé.', kids: "Montée possible à l'Acrocorinthe si le temps le permet.", access: 'Parking à l\'entrée du site.', link: ODY },
  osios: { best: 'Matin, avant les groupes. Tenue couvrante demandée (épaules et genoux).', kids: 'Mosaïques à hauteur de regard, ambiance calme.', access: 'Route de montagne sinueuse depuis l\'axe principal, parking sur place.', link: MUS },
  arachova: { best: "Fin d'après-midi : promenade et achats.", kids: 'Ruelles pentues et escaliers : bonnes chaussures.', access: 'Stationnement le long de la route principale.', link: null },
  delphes: { best: 'Soirée au village, vue sur la vallée.', kids: 'Terrasses face à la mer d\'oliviers.', access: 'Rues étroites : se garer près de l\'hébergement.', link: null },
  site: { best: "À l'ouverture : montée régulière jusqu'au stade.", kids: 'Course sur la piste du stade. Montée longue : eau et pauses.', access: 'Musée à 200 m en contrebas du site : se garer au parking public.', link: ODY },
  itea: { best: 'Déjeuner de poisson sur le port.', kids: 'Plage de galets, jeux au bord de l\'eau.', access: 'Parking du port.', link: null },
  livadia: { best: 'Pause fraîche avant la route vers Athènes.', kids: 'Passerelles au-dessus de la rivière, canards.', access: 'Parking près du parc Krya.', link: null },
  athenes: { best: 'Arrivée en fin de journée : tavernes de Plaka.', kids: 'Quartier piéton, glaces et bonbons tout le long.', access: 'Voitures interdites ou limitées : garer à l\'hébergement.', link: null },
}

const q = (question, options, answer, why) => ({ question, options, answer, why })

export const quiz = {
  acropole: [
    q('À quelle déesse le Parthénon est-il dédié ?', ['Athéna', 'Aphrodite', 'Héra'], 0, "Athéna, protectrice de la ville d'Athènes."),
    q("Comment s'appellent les statues de femmes qui soutiennent le portique de l'Érechthéion ?", ['Les Titanides', 'Les Caryatides', 'Les Sirènes'], 1, 'Ce sont les Caryatides. Les originales sont au musée de l\'Acropole.'),
    q('Quand a été construit le Parthénon ?', ['Au Ve siècle av. J.-C.', 'Au IIe siècle apr. J.-C.', 'Au VIIIe siècle av. J.-C.'], 0, 'Entre 447 et 432 av. J.-C., à l\'époque de Périclès.'),
  ],
  musee: [
    q('Que voit-on à travers le sol de verre à l\'entrée ?', ['Un aquarium', 'Les fouilles d\'un quartier antique', 'Un ancien port'], 1, "Les vestiges d'un quartier de la ville antique."),
    q('Les sculptures antiques de marbre étaient à l\'origine :', ['Blanches comme aujourd\'hui', 'Peintes de couleurs vives', 'Dorées partout'], 1, 'Les couleurs ont disparu avec le temps.'),
    q('Où se trouve une autre grande partie de la frise du Parthénon ?', ['Au Louvre, Paris', 'Au British Museum, Londres', 'Au Prado, Madrid'], 1, 'Au British Museum : sa restitution est un sujet de débat.'),
  ],
  agora: [
    q('Que signifie « agora » ?', ['Une prison', 'Une place publique et un marché', 'Un théâtre'], 1, "On y échangeait, on y votait, on y discutait."),
    q("Le temple d'Héphaïstos est dédié au dieu :", ['Des forgerons', 'De la mer', 'De la guerre'], 0, "Héphaïstos est le dieu du feu et de la forge."),
  ],
  monast: [
    q('Que signifie Monastiraki ?', ['Petit monastère', 'Grand marché', 'Place des moines noirs'], 0, 'Du nom de l\'ancien petit monastère de la place.'),
    q('Quel monument voit-on au-dessus de la place ?', ["L'Acropole", 'Le Mont Olympe', 'Le Pnyx'], 0, "L'Acropole domine toute la vieille ville."),
  ],
  canal: [
    q('Quelle longueur fait le canal de Corinthe ?', ['630 m', '6,3 km', '63 km'], 1, '6,3 km de long pour seulement 21 m de large.'),
    q('Grâce au canal, le Péloponnèse devient :', ['Une péninsule agrandie', 'Une île', 'Un lac'], 1, "Il sépare le Péloponnèse du continent."),
  ],
  epidaure: [
    q('Asclépios, dont le sanctuaire est ici, est le dieu :', ['De la médecine', 'Du vin', 'Des voyageurs'], 0, "On venait s'y faire soigner."),
    q("Pourquoi ce théâtre est-il célèbre ?", ['Pour sa taille minuscule', 'Pour son acoustique remarquable', 'Pour son toit'], 1, 'Un murmure se perçoit depuis les derniers gradins.'),
    q('Le théâtre accueille aujourd\'hui :', ['Des courses de chars', 'Des représentations en été', 'Un marché'], 1, "Le Festival d'Athènes et d'Épidaure."),
  ],
  nauplie: [
    q('Nauplie a été la première capitale :', ['De la Grèce moderne', 'De la Grèce antique', "De l'Empire byzantin"], 0, 'Entre 1823 et 1834.'),
    q('Qui a bâti les façades de la vieille ville et le Palamidi ?', ['Les Vénitiens', 'Les Vikings', 'Les Romains'], 0, 'Venise a dominé la ville au Moyen Âge puis au XVIIIe siècle.'),
  ],
  mycenes: [
    q('Quel animal orne la Porte principale ?', ['Des lions', 'Des aigles', 'Des taureaux'], 0, 'La Porte des Lions.'),
    q('Selon Homère, qui régnait à Mycènes ?', ['Agamemnon', 'Ulysse', 'Achille'], 0, 'Agamemnon, chef des Grecs devant Troie.'),
    q('Qui a fouillé le site en 1876 ?', ['Heinrich Schliemann', 'Jacques Cousteau', 'Howard Carter'], 0, "L'archéologue allemand a découvert le cercle des tombes royales."),
  ],
  tirynthe: [
    q('Pourquoi dit-on « cyclopéennes » ?', ['Les murs ont un seul œil', 'On pensait que seuls des Cyclopes pouvaient porter de tels blocs', 'Ils sont ronds'], 1, 'Les blocs pèsent plusieurs tonnes.'),
    q('Quel héros légendaire est lié à Tirynthe ?', ['Héraclès', 'Persée', 'Thésée'], 0, 'Héraclès et ses douze travaux.'),
  ],
  palamidi: [
    q('Qui a construit la forteresse ?', ['Les Vénitiens', 'Les Mycéniens', 'Les Normands'], 0, 'Au début du XVIIIe siècle.'),
    q('Quel golfe voit-on depuis le sommet ?', ["Le golfe d'Argolide", 'Le golfe du Lion', 'Le golfe de Gascogne'], 0, "Le golfe d'Argolide."),
  ],
  bourtzi: [
    q('Où se trouve le Bourtzi ?', ['Sur un îlot dans le port', 'Au sommet d\'une colline', 'Dans la forêt'], 0, 'À quelques centaines de mètres du quai.'),
    q('À quoi servait-il pour les Vénitiens ?', ['À protéger le port', 'À stocker du vin', 'À produire du sel'], 0, 'Une chaîne pouvait barrer l\'entrée du port.'),
  ],
  karathona: [
    q('Dans quel golfe se trouve la plage ?', ["Le golfe d'Argolide", 'Le golfe de Corinthe', 'Le golfe de Gascogne'], 0, "Le golfe d'Argolide, ouvert sur la mer Égée."),
    q('Comment est l\'eau en avril ?', ['Fraîche', 'Brûlante', 'Gelée'], 0, 'Encore fraîche : pieds dans l\'eau plutôt que baignade.'),
  ],
  corinthe: [
    q("Le temple d'Apollon est de style :", ['Dorique', 'Gothique', 'Roman'], 0, 'Colonnes doriques monolithiques, du VIe siècle av. J.-C.'),
    q('Qui est venu prêcher à Corinthe ?', ['Saint Paul', 'Saint Louis', 'Saint Nicolas'], 0, 'Les Épîtres aux Corinthiens lui sont attribuées.'),
    q("Quel animal légendaire boit à la source de l'Acrocorinthe ?", ['Pégase', 'Le minotaure', 'Cerbère'], 0, 'Le cheval ailé Pégase.'),
  ],
  osios: [
    q('Quel fond couvre les célèbres mosaïques ?', ['Un fond bleu', 'Un fond d\'or', 'Un fond noir'], 1, "Les mosaïques byzantines sont à fond d'or."),
    q('Depuis quel siècle date le monastère ?', ['Le Xe', 'Le XVe', 'Le XIXe'], 0, 'Fondé au Xe siècle, inscrit à l\'UNESCO.'),
  ],
  arachova: [
    q('Sur les pentes de quelle montagne se trouve Arachova ?', ['Le Parnasse', "L'Olympe", "L'Etna"], 0, 'Le Parnasse, montagne d\'Apollon et des Muses.'),
    q('Quel produit local est célèbre ?', ['Le fromage formaela', 'Le camembert', 'Le chocolat'], 0, 'Un fromage grillé typique de la région.'),
  ],
  delphes: [
    q('Selon la légende, comment Zeus a-t-il trouvé le centre du monde ?', ['En lâchant deux aigles', 'En lançant un trident', 'En suivant une étoile'], 0, 'Deux aigles lâchés aux deux bouts du monde se sont croisés ici.'),
  ],
  site: [
    q('Comment s\'appelait la prêtresse de l\'oracle ?', ['La Pythie', 'La Sibylle', 'La Muse'], 0, "La Pythie rendait les oracles d'Apollon."),
    q('Quel dieu honorait-on à Delphes ?', ['Apollon', 'Poséidon', 'Arès'], 0, 'Apollon.'),
    q('Dans quelle matière est l\'Aurige, célèbre statue du musée ?', ['Bronze', 'Argile', 'Bois'], 0, 'Une rare grande statue de bronze antique conservée.'),
  ],
  itea: [
    q('Quel arbre couvre la vallée entre Delphes et Itéa ?', ['L\'olivier', 'Le palmier', 'Le sapin'], 0, 'La grande oliveraie de la plaine.'),
    q('Sur quel golfe se trouve Itéa ?', ['Le golfe de Corinthe', 'Le golfe de Gascogne', 'Le golfe Persique'], 0, 'Le golfe de Corinthe.'),
  ],
  livadia: [
    q('Quel oracle antique se trouvait près de Livadia ?', ['Celui de Trophonios', 'Celui de Zeus à Olympie', 'Celui de Dodone'], 0, 'L\'oracle de Trophonios, dans une grotte.'),
    q('Quel élément fait le charme du parc ?', ['La rivière et ses cascades', 'Un lac gelé', 'Un volcan'], 0, 'La rivière Hercyne traverse la ville.'),
  ],
  athenes: [
    q("Selon la légende, qui a donné son nom à Athènes ?", ['Athéna, avec un olivier', 'Poséidon, avec une source', 'Zeus, avec un éclair'], 0, 'Athéna a offert l\'olivier, et gagné contre Poséidon.'),
  ],
}
