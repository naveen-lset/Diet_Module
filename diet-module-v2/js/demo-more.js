// js/demo-more.js — more demo data, so the module can be reviewed at a real zoo's volume (owner, 5 Dec 2026: "When you are deploying, add
// more dummy data to review. 150 species, different different diet plans like that."). 136 more species (150 in all) with their taxonomy,
// new sections and enclosures over the ten sites, their animals, diets of every kind, level and state, requests in every state, old PDFs.
// Deterministic: one seeded random sequence, so every load builds the same zoo. SEED (data.js) calls moreDemo just before it returns, and
// builds the plans with its own builder (mkPlan). Nothing here changes or renumbers the seeds above it. New ids: species 900001+, sections
// 9001+, enclosures 40001+, animals 4000001+, plans 1001+, events after SEED's, requests REQ38-00524+.

/* the new sections: [id, name, site] */
const MORE_SECTIONS = [
  [9001, 'Big Cat Ridge', 29], [9002, 'Bear Hollow', 29], [9003, 'Savanna Plains', 29], [9004, 'Elephant Valley', 29], [9005, 'Deer Park', 29],
  [9006, 'Wolf Woods', 29], [9007, "Children's Farm", 29], [9008, 'Antelope Meadows', 29],
  [9011, 'Parrot Aviaries', 210], [9012, 'Raptor Mews', 210], [9013, 'Pheasantry', 210], [9014, 'Hornbill Aviary', 210], [9015, 'Songbird Walk-through', 210],
  [9021, 'Ratite Plains', 47], [9022, 'Vulture Ridge', 47], [9023, 'Owl Barn', 47], [9024, 'Breeding Aviaries', 47],
  [9031, 'Flamingo Lagoon', 57], [9032, 'Waterfowl Lake', 57], [9033, 'Crane Marsh', 57], [9034, 'Otter Creek', 57], [9035, 'Penguin Cove', 57],
  [9036, 'Hippo River', 57], [9037, 'Riverbank Paddocks', 57],
  [9041, 'Chelonian House', 209], [9042, 'Snake House', 209], [9043, 'Lizard Lodge', 209], [9044, 'Crocodile Swamp', 209],
  [9051, 'Recovery Wards', 211], [9052, 'Isolation Block', 211],
  [9061, 'Great Ape House', 212], [9062, 'Monkey Island', 212], [9063, 'Lemur Walk', 212], [9064, 'Gibbon Canopy', 212], [9065, 'Callitrichid House', 212],
  [9071, 'Nocturnal Forest', 213], [9072, 'Night Cat Trail', 213], [9073, 'Fruit Bat Cave', 213],
  [9081, 'Burrow Gallery', 214], [9082, 'Small Carnivore Row', 214],
  [9091, 'Amphibian House', 215], [9092, 'Tropical Aquarium', 215], [9093, 'Rainforest Dome', 215],
];
/* the new species: [short name (for diet names), common name, scientific name, class (M mammalia · B aves · R reptilia · A amphibia ·
   T teleostei), order, family, genus, diet style, adult weight kg, animals 'min-max', section, enclosure name ('#…' = numbered across the
   section)]. Diet styles: C carnivore · P piscivore · H herbivore · L folivore · F frugivore · I insectivore · O omnivore · G granivore ·
   N nectarivore. */
const MORE_SPECIES = [
  ['Lion', 'Asiatic Lion', 'Panthera leo persica', 'M', 'Carnivora', 'Felidae', 'Panthera', 'C', 160, '3-7', 9001, 'Lion Enclosure'],
  ['Tiger', 'Bengal Tiger', 'Panthera tigris tigris', 'M', 'Carnivora', 'Felidae', 'Panthera', 'C', 180, '2-5', 9001, 'Tiger Enclosure'],
  ['Leopard', 'Indian Leopard', 'Panthera pardus fusca', 'M', 'Carnivora', 'Felidae', 'Panthera', 'C', 50, '2-4', 9001, 'Leopard Enclosure'],
  ['Jaguar', 'Jaguar', 'Panthera onca', 'M', 'Carnivora', 'Felidae', 'Panthera', 'C', 80, '2-3', 9001, 'Jaguar Enclosure'],
  ['Snow Leopard', 'Snow Leopard', 'Panthera uncia', 'M', 'Carnivora', 'Felidae', 'Panthera', 'C', 40, '2-3', 9001, 'Snow Leopard Enclosure'],
  ['Cheetah', 'Cheetah', 'Acinonyx jubatus', 'M', 'Carnivora', 'Felidae', 'Acinonyx', 'C', 45, '2-5', 9003, 'Cheetah Run'],
  ['Clouded Leopard', 'Clouded Leopard', 'Neofelis nebulosa', 'M', 'Carnivora', 'Felidae', 'Neofelis', 'C', 18, '2-3', 9072, 'Clouded Leopard Enclosure'],
  ['Caracal', 'Caracal', 'Caracal caracal', 'M', 'Carnivora', 'Felidae', 'Caracal', 'C', 14, '2-3', 9072, 'Caracal Enclosure'],
  ['Fishing Cat', 'Fishing Cat', 'Prionailurus viverrinus', 'M', 'Carnivora', 'Felidae', 'Prionailurus', 'P', 10, '2-4', 9072, 'Fishing Cat Enclosure'],
  ['Wolf', 'Indian Wolf', 'Canis lupus pallipes', 'M', 'Carnivora', 'Canidae', 'Canis', 'C', 25, '4-9', 9006, 'Wolf Enclosure'],
  ['Dhole', 'Dhole', 'Cuon alpinus', 'M', 'Carnivora', 'Canidae', 'Cuon', 'C', 15, '5-12', 9006, 'Dhole Enclosure'],
  ['Jackal', 'Golden Jackal', 'Canis aureus', 'M', 'Carnivora', 'Canidae', 'Canis', 'O', 9, '3-6', 9071, 'Jackal Enclosure'],
  ['Hyena', 'Striped Hyena', 'Hyaena hyaena', 'M', 'Carnivora', 'Hyaenidae', 'Hyaena', 'C', 35, '2-4', 9071, 'Hyena Enclosure'],
  ['Sloth Bear', 'Sloth Bear', 'Melursus ursinus', 'M', 'Carnivora', 'Ursidae', 'Melursus', 'O', 100, '2-6', 9002, 'Sloth Bear Enclosure'],
  ['Black Bear', 'Himalayan Black Bear', 'Ursus thibetanus', 'M', 'Carnivora', 'Ursidae', 'Ursus', 'O', 120, '2-4', 9002, 'Black Bear Enclosure'],
  ['Sun Bear', 'Sun Bear', 'Helarctos malayanus', 'M', 'Carnivora', 'Ursidae', 'Helarctos', 'O', 50, '2-3', 9002, 'Sun Bear Enclosure'],
  ['Red Panda', 'Red Panda', 'Ailurus fulgens', 'M', 'Carnivora', 'Ailuridae', 'Ailurus', 'L', 5, '2-4', 9002, 'Red Panda Enclosure'],
  ['Small-clawed Otter', 'Asian Small-clawed Otter', 'Aonyx cinereus', 'M', 'Carnivora', 'Mustelidae', 'Aonyx', 'P', 4, '4-10', 9034, 'Small-clawed Otter Pool'],
  ['Smooth-coated Otter', 'Smooth-coated Otter', 'Lutrogale perspicillata', 'M', 'Carnivora', 'Mustelidae', 'Lutrogale', 'P', 9, '3-7', 9034, 'Smooth-coated Otter Pool'],
  ['Palm Civet', 'Common Palm Civet', 'Paradoxurus hermaphroditus', 'M', 'Carnivora', 'Viverridae', 'Paradoxurus', 'F', 3, '2-5', 9071, 'Palm Civet Enclosure'],
  ['Binturong', 'Binturong', 'Arctictis binturong', 'M', 'Carnivora', 'Viverridae', 'Arctictis', 'F', 14, '2-3', 9071, 'Binturong Enclosure'],
  ['Mongoose', 'Indian Grey Mongoose', 'Urva edwardsii', 'M', 'Carnivora', 'Herpestidae', 'Urva', 'C', 1.5, '2-6', 9082, 'Mongoose Enclosure'],
  ['Coati', 'Ring-tailed Coati', 'Nasua nasua', 'M', 'Carnivora', 'Procyonidae', 'Nasua', 'O', 5, '3-8', 9082, 'Coati Enclosure'],
  ['Fennec Fox', 'Fennec Fox', 'Vulpes zerda', 'M', 'Carnivora', 'Canidae', 'Vulpes', 'O', 1.2, '2-5', 9082, 'Fennec Enclosure'],
  ['Sumatran Orangutan', 'Sumatran Orangutan', 'Pongo abelii', 'M', 'Primates', 'Hominidae', 'Pongo', 'F', 60, '2-5', 9061, 'Orangutan Island'],
  ['Bornean Orangutan', 'Bornean Orangutan', 'Pongo pygmaeus', 'M', 'Primates', 'Hominidae', 'Pongo', 'F', 65, '2-4', 9061, 'Orangutan Den'],
  ['Gorilla', 'Western Lowland Gorilla', 'Gorilla gorilla gorilla', 'M', 'Primates', 'Hominidae', 'Gorilla', 'L', 140, '3-7', 9061, 'Gorilla Enclosure'],
  ['Chimpanzee', 'Common Chimpanzee', 'Pan troglodytes', 'M', 'Primates', 'Hominidae', 'Pan', 'O', 50, '4-10', 9061, 'Chimpanzee Enclosure'],
  ['Hoolock Gibbon', 'Western Hoolock Gibbon', 'Hoolock hoolock', 'M', 'Primates', 'Hylobatidae', 'Hoolock', 'F', 7, '2-4', 9064, 'Hoolock Gibbon Enclosure'],
  ['Siamang', 'Siamang', 'Symphalangus syndactylus', 'M', 'Primates', 'Hylobatidae', 'Symphalangus', 'L', 11, '2-4', 9064, 'Siamang Enclosure'],
  ['Lion-tailed Macaque', 'Lion-tailed Macaque', 'Macaca silenus', 'M', 'Primates', 'Cercopithecidae', 'Macaca', 'O', 7, '4-12', 9062, 'Lion-tailed Macaque Enclosure'],
  ['Bonnet Macaque', 'Bonnet Macaque', 'Macaca radiata', 'M', 'Primates', 'Cercopithecidae', 'Macaca', 'O', 6, '5-14', 9062, 'Bonnet Macaque Island'],
  ['Nilgiri Langur', 'Nilgiri Langur', 'Semnopithecus johnii', 'M', 'Primates', 'Cercopithecidae', 'Semnopithecus', 'L', 11, '3-8', 9062, 'Langur Enclosure'],
  ['Mandrill', 'Mandrill', 'Mandrillus sphinx', 'M', 'Primates', 'Cercopithecidae', 'Mandrillus', 'O', 20, '3-8', 9062, 'Mandrill Enclosure'],
  ['Colobus', 'Mantled Guereza', 'Colobus guereza', 'M', 'Primates', 'Cercopithecidae', 'Colobus', 'L', 10, '3-7', 9062, 'Colobus Enclosure'],
  ['Ring-tailed Lemur', 'Ring-tailed Lemur', 'Lemur catta', 'M', 'Primates', 'Lemuridae', 'Lemur', 'F', 2.5, '4-12', 9063, 'Ring-tailed Lemur Island'],
  ['Ruffed Lemur', 'Black-and-white Ruffed Lemur', 'Varecia variegata', 'M', 'Primates', 'Lemuridae', 'Varecia', 'F', 3.5, '2-6', 9063, 'Ruffed Lemur Enclosure'],
  ['Common Marmoset', 'Common Marmoset', 'Callithrix jacchus', 'M', 'Primates', 'Callitrichidae', 'Callithrix', 'O', 0.35, '3-8', 9065, 'Common Marmoset Cage'],
  ['Golden Lion Tamarin', 'Golden Lion Tamarin', 'Leontopithecus rosalia', 'M', 'Primates', 'Callitrichidae', 'Leontopithecus', 'O', 0.6, '2-6', 9065, 'Tamarin Cage'],
  ['Slow Loris', 'Bengal Slow Loris', 'Nycticebus bengalensis', 'M', 'Primates', 'Lorisidae', 'Nycticebus', 'I', 1.2, '2-4', 9071, 'Loris Room'],
  ['Elephant', 'Asian Elephant', 'Elephas maximus', 'M', 'Proboscidea', 'Elephantidae', 'Elephas', 'H', 3200, '3-6', 9004, 'Elephant Paddock'],
  ['Rhino', 'Indian Rhinoceros', 'Rhinoceros unicornis', 'M', 'Perissodactyla', 'Rhinocerotidae', 'Rhinoceros', 'H', 2000, '2-4', 9004, 'Rhino Paddock'],
  ['Hippo', 'Common Hippopotamus', 'Hippopotamus amphibius', 'M', 'Artiodactyla', 'Hippopotamidae', 'Hippopotamus', 'H', 1500, '2-5', 9036, 'Hippo Pool'],
  ['Pygmy Hippo', 'Pygmy Hippopotamus', 'Choeropsis liberiensis', 'M', 'Artiodactyla', 'Hippopotamidae', 'Choeropsis', 'H', 230, '2-3', 9036, 'Pygmy Hippo Pool'],
  ['Giraffe', 'Reticulated Giraffe', 'Giraffa reticulata', 'M', 'Artiodactyla', 'Giraffidae', 'Giraffa', 'H', 900, '3-7', 9003, 'Giraffe House'],
  ['Zebra', 'Plains Zebra', 'Equus quagga', 'M', 'Perissodactyla', 'Equidae', 'Equus', 'H', 300, '4-10', 9003, 'Zebra Paddock'],
  ["Grévy's Zebra", "Grévy's Zebra", 'Equus grevyi', 'M', 'Perissodactyla', 'Equidae', 'Equus', 'H', 400, '3-6', 9003, "Grévy's Zebra Paddock"],
  ['Gaur', 'Gaur', 'Bos gaurus', 'M', 'Artiodactyla', 'Bovidae', 'Bos', 'H', 800, '3-8', 9008, 'Gaur Paddock'],
  ['Nilgai', 'Nilgai', 'Boselaphus tragocamelus', 'M', 'Artiodactyla', 'Bovidae', 'Boselaphus', 'H', 200, '4-10', 9008, 'Nilgai Paddock'],
  ['Bison', 'American Bison', 'Bison bison', 'M', 'Artiodactyla', 'Bovidae', 'Bison', 'H', 700, '3-8', 9003, 'Bison Paddock'],
  ['Sambar', 'Sambar Deer', 'Rusa unicolor', 'M', 'Artiodactyla', 'Cervidae', 'Rusa', 'H', 200, '4-12', 9005, 'Sambar Paddock'],
  ['Chital', 'Chital', 'Axis axis', 'M', 'Artiodactyla', 'Cervidae', 'Axis', 'H', 60, '6-14', 9005, 'Chital Paddock'],
  ['Barasingha', 'Barasingha', 'Rucervus duvaucelii', 'M', 'Artiodactyla', 'Cervidae', 'Rucervus', 'H', 170, '4-12', 9037, 'Barasingha Marsh'],
  ['Barking Deer', 'Indian Muntjac', 'Muntiacus muntjak', 'M', 'Artiodactyla', 'Cervidae', 'Muntiacus', 'H', 25, '2-6', 9005, 'Muntjac Paddock'],
  ['Wild Boar', 'Indian Wild Boar', 'Sus scrofa cristatus', 'M', 'Artiodactyla', 'Suidae', 'Sus', 'O', 90, '3-8', 9005, 'Boar Enclosure'],
  ['Camel', 'Dromedary Camel', 'Camelus dromedarius', 'M', 'Artiodactyla', 'Camelidae', 'Camelus', 'H', 500, '2-5', 9007, 'Camel Paddock'],
  ['Tapir', 'Malayan Tapir', 'Tapirus indicus', 'M', 'Perissodactyla', 'Tapiridae', 'Tapirus', 'H', 300, '2-3', 9093, 'Tapir Enclosure'],
  ['Pygmy Goat', 'Pygmy Goat', 'Capra hircus', 'M', 'Artiodactyla', 'Bovidae', 'Capra', 'H', 25, '4-12', 9007, 'Goat Barn'],
  ['Porcupine', 'Indian Crested Porcupine', 'Hystrix indica', 'M', 'Rodentia', 'Hystricidae', 'Hystrix', 'H', 14, '2-6', 9081, 'Porcupine Burrow'],
  ['Capybara', 'Capybara', 'Hydrochoerus hydrochaeris', 'M', 'Rodentia', 'Caviidae', 'Hydrochoerus', 'H', 50, '3-8', 9037, 'Capybara Meadow'],
  ['Rabbit', 'Domestic Rabbit', 'Oryctolagus cuniculus', 'M', 'Lagomorpha', 'Leporidae', 'Oryctolagus', 'H', 2.5, '4-12', 9007, 'Rabbit Warren'],
  ['Pangolin', 'Indian Pangolin', 'Manis crassicaudata', 'M', 'Pholidota', 'Manidae', 'Manis', 'I', 12, '2-3', 9071, 'Pangolin Burrow'],
  ['Anteater', 'Giant Anteater', 'Myrmecophaga tridactyla', 'M', 'Pilosa', 'Myrmecophagidae', 'Myrmecophaga', 'I', 35, '2-3', 9093, 'Anteater Enclosure'],
  ['Two-toed Sloth', "Hoffmann's Two-toed Sloth", 'Choloepus hoffmanni', 'M', 'Pilosa', 'Choloepodidae', 'Choloepus', 'L', 6, '2-3', 9093, 'Sloth Canopy'],
  ['Flying Fox', 'Indian Flying Fox', 'Pteropus medius', 'M', 'Chiroptera', 'Pteropodidae', 'Pteropus', 'F', 0.9, '8-14', 9073, 'Flying Fox Roost'],
  ['Kangaroo', 'Red Kangaroo', 'Osphranter rufus', 'M', 'Diprotodontia', 'Macropodidae', 'Osphranter', 'H', 60, '3-8', 9003, 'Kangaroo Walk'],

  ['Blue-and-yellow Macaw', 'Blue-and-yellow Macaw', 'Ara ararauna', 'B', 'Psittaciformes', 'Psittacidae', 'Ara', 'G', 1.1, '2-6', 9011, '#Parrot Aviary'],
  ['Scarlet Macaw', 'Scarlet Macaw', 'Ara macao', 'B', 'Psittaciformes', 'Psittacidae', 'Ara', 'G', 1, '2-4', 9011, '#Parrot Aviary'],
  ['Hyacinth Macaw', 'Hyacinth Macaw', 'Anodorhynchus hyacinthinus', 'B', 'Psittaciformes', 'Psittacidae', 'Anodorhynchus', 'G', 1.4, '4-6', 9011, '#Parrot Aviary'],
  ['African Grey', 'African Grey Parrot', 'Psittacus erithacus', 'B', 'Psittaciformes', 'Psittacidae', 'Psittacus', 'G', 0.45, '2-6', 9011, '#Parrot Aviary'],
  ['Cockatoo', 'Sulphur-crested Cockatoo', 'Cacatua galerita', 'B', 'Psittaciformes', 'Cacatuidae', 'Cacatua', 'G', 0.85, '2-5', 9011, '#Parrot Aviary'],
  ['Budgerigar', 'Budgerigar', 'Melopsittacus undulatus', 'B', 'Psittaciformes', 'Psittaculidae', 'Melopsittacus', 'G', 0.035, '8-14', 9011, '#Parrot Aviary'],
  ['Alexandrine Parakeet', 'Alexandrine Parakeet', 'Psittacula eupatria', 'B', 'Psittaciformes', 'Psittaculidae', 'Psittacula', 'G', 0.25, '3-8', 9011, '#Parrot Aviary'],
  ['Plum-headed Parakeet', 'Plum-headed Parakeet', 'Psittacula cyanocephala', 'B', 'Psittaciformes', 'Psittaculidae', 'Psittacula', 'G', 0.08, '3-8', 9011, '#Parrot Aviary'],
  ['Lorikeet', 'Rainbow Lorikeet', 'Trichoglossus moluccanus', 'B', 'Psittaciformes', 'Psittaculidae', 'Trichoglossus', 'N', 0.13, '4-12', 9011, '#Parrot Aviary'],
  ['Eagle-Owl', 'Indian Eagle-Owl', 'Bubo bengalensis', 'B', 'Strigiformes', 'Strigidae', 'Bubo', 'C', 1.5, '2-4', 9023, '#Owl Mews'],
  ['Barn Owl', 'Barn Owl', 'Tyto alba', 'B', 'Strigiformes', 'Tytonidae', 'Tyto', 'C', 0.4, '2-6', 9023, '#Owl Mews'],
  ['Fish Owl', 'Brown Fish Owl', 'Ketupa zeylonensis', 'B', 'Strigiformes', 'Strigidae', 'Ketupa', 'P', 1.3, '2-3', 9023, '#Owl Mews'],
  ['Serpent Eagle', 'Crested Serpent Eagle', 'Spilornis cheela', 'B', 'Accipitriformes', 'Accipitridae', 'Spilornis', 'C', 1.5, '2-3', 9012, '#Raptor Mews'],
  ['Black Kite', 'Black Kite', 'Milvus migrans', 'B', 'Accipitriformes', 'Accipitridae', 'Milvus', 'C', 0.8, '2-6', 9012, '#Raptor Mews'],
  ['White-rumped Vulture', 'White-rumped Vulture', 'Gyps bengalensis', 'B', 'Accipitriformes', 'Accipitridae', 'Gyps', 'C', 5, '4-12', 9022, '#Vulture Aviary'],
  ['Indian Vulture', 'Indian Vulture', 'Gyps indicus', 'B', 'Accipitriformes', 'Accipitridae', 'Gyps', 'C', 6, '3-10', 9022, '#Vulture Aviary'],
  ['Peregrine', 'Peregrine Falcon', 'Falco peregrinus', 'B', 'Falconiformes', 'Falconidae', 'Falco', 'C', 0.9, '2-3', 9012, '#Raptor Mews'],
  ['Flamingo', 'Greater Flamingo', 'Phoenicopterus roseus', 'B', 'Phoenicopteriformes', 'Phoenicopteridae', 'Phoenicopterus', 'O', 3, '8-14', 9031, 'Flamingo Pool'],
  ['Lesser Flamingo', 'Lesser Flamingo', 'Phoeniconaias minor', 'B', 'Phoenicopteriformes', 'Phoenicopteridae', 'Phoeniconaias', 'O', 2, '8-14', 9031, 'Lesser Flamingo Pool'],
  ['Painted Stork', 'Painted Stork', 'Mycteria leucocephala', 'B', 'Ciconiiformes', 'Ciconiidae', 'Mycteria', 'P', 3, '4-12', 9033, '#Marsh Aviary'],
  ['Grey Heron', 'Grey Heron', 'Ardea cinerea', 'B', 'Pelecaniformes', 'Ardeidae', 'Ardea', 'P', 1.5, '2-6', 9033, '#Marsh Aviary'],
  ['Pelican', 'Spot-billed Pelican', 'Pelecanus philippensis', 'B', 'Pelecaniformes', 'Pelecanidae', 'Pelecanus', 'P', 5, '3-8', 9032, 'Pelican Pond'],
  ['Sarus Crane', 'Sarus Crane', 'Antigone antigone', 'B', 'Gruiformes', 'Gruidae', 'Antigone', 'O', 7, '2-4', 9033, 'Sarus Crane Paddock'],
  ['Demoiselle Crane', 'Demoiselle Crane', 'Grus virgo', 'B', 'Gruiformes', 'Gruidae', 'Grus', 'G', 2.5, '2-6', 9033, 'Demoiselle Crane Paddock'],
  ['Bar-headed Goose', 'Bar-headed Goose', 'Anser indicus', 'B', 'Anseriformes', 'Anatidae', 'Anser', 'G', 2.5, '4-12', 9032, '#Waterfowl Pond'],
  ['Mute Swan', 'Mute Swan', 'Cygnus olor', 'B', 'Anseriformes', 'Anatidae', 'Cygnus', 'H', 11, '2-4', 9032, '#Waterfowl Pond'],
  ['Black Swan', 'Black Swan', 'Cygnus atratus', 'B', 'Anseriformes', 'Anatidae', 'Cygnus', 'H', 6, '2-6', 9032, '#Waterfowl Pond'],
  ['Penguin', 'Humboldt Penguin', 'Spheniscus humboldti', 'B', 'Sphenisciformes', 'Spheniscidae', 'Spheniscus', 'P', 4.5, '6-14', 9035, 'Penguin Pool'],
  ['Peafowl', 'Indian Peafowl', 'Pavo cristatus', 'B', 'Galliformes', 'Phasianidae', 'Pavo', 'G', 4.5, '4-12', 9013, '#Pheasant Aviary'],
  ['Golden Pheasant', 'Golden Pheasant', 'Chrysolophus pictus', 'B', 'Galliformes', 'Phasianidae', 'Chrysolophus', 'G', 0.7, '2-8', 9013, '#Pheasant Aviary'],
  ['Monal', 'Himalayan Monal', 'Lophophorus impejanus', 'B', 'Galliformes', 'Phasianidae', 'Lophophorus', 'O', 2.2, '2-5', 9013, '#Pheasant Aviary'],
  ['Ostrich', 'Common Ostrich', 'Struthio camelus', 'B', 'Struthioniformes', 'Struthionidae', 'Struthio', 'H', 110, '3-8', 9021, 'Ostrich Paddock'],
  ['Emu', 'Emu', 'Dromaius novaehollandiae', 'B', 'Casuariiformes', 'Dromaiidae', 'Dromaius', 'O', 40, '3-8', 9021, 'Emu Paddock'],
  ['Rhea', 'Greater Rhea', 'Rhea americana', 'B', 'Rheiformes', 'Rheidae', 'Rhea', 'H', 25, '3-8', 9021, 'Rhea Paddock'],
  ['Great Hornbill', 'Great Hornbill', 'Buceros bicornis', 'B', 'Bucerotiformes', 'Bucerotidae', 'Buceros', 'F', 3, '2-4', 9014, '#Hornbill Aviary'],
  ['Toucan', 'Toco Toucan', 'Ramphastos toco', 'B', 'Piciformes', 'Ramphastidae', 'Ramphastos', 'F', 0.6, '2-4', 9014, '#Hornbill Aviary'],
  ['Zebra Finch', 'Zebra Finch', 'Taeniopygia guttata', 'B', 'Passeriformes', 'Estrildidae', 'Taeniopygia', 'G', 0.012, '8-14', 9015, '#Walk-through Aviary'],
  ['Crowned Pigeon', 'Victoria Crowned Pigeon', 'Goura victoria', 'B', 'Columbiformes', 'Columbidae', 'Goura', 'F', 2.5, '2-4', 9015, '#Walk-through Aviary'],

  ['Star Tortoise', 'Indian Star Tortoise', 'Geochelone elegans', 'R', 'Testudines', 'Testudinidae', 'Geochelone', 'H', 1.5, '4-12', 9041, '#Tortoise Pen'],
  ['Sulcata Tortoise', 'African Spurred Tortoise', 'Centrochelys sulcata', 'R', 'Testudines', 'Testudinidae', 'Centrochelys', 'H', 40, '2-6', 9041, '#Tortoise Pen'],
  ['Elongated Tortoise', 'Elongated Tortoise', 'Indotestudo elongata', 'R', 'Testudines', 'Testudinidae', 'Indotestudo', 'H', 3, '2-5', 9041, '#Tortoise Pen'],
  ['Flapshell Turtle', 'Indian Flapshell Turtle', 'Lissemys punctata', 'R', 'Testudines', 'Trionychidae', 'Lissemys', 'O', 1.5, '3-8', 9041, '#Turtle Pond'],
  ['Slider', 'Red-eared Slider', 'Trachemys scripta elegans', 'R', 'Testudines', 'Emydidae', 'Trachemys', 'O', 1.2, '4-14', 9041, '#Turtle Pond'],
  ['Rock Python', 'Indian Rock Python', 'Python molurus', 'R', 'Squamata', 'Pythonidae', 'Python', 'C', 30, '2-4', 9042, '#Vivarium'],
  ['Burmese Python', 'Burmese Python', 'Python bivittatus', 'R', 'Squamata', 'Pythonidae', 'Python', 'C', 40, '2-3', 9042, '#Vivarium'],
  ['King Cobra', 'King Cobra', 'Ophiophagus hannah', 'R', 'Squamata', 'Elapidae', 'Ophiophagus', 'C', 6, '2-3', 9042, '#Vivarium'],
  ['Cobra', 'Spectacled Cobra', 'Naja naja', 'R', 'Squamata', 'Elapidae', 'Naja', 'C', 2, '2-5', 9042, '#Vivarium'],
  ['Anaconda', 'Green Anaconda', 'Eunectes murinus', 'R', 'Squamata', 'Boidae', 'Eunectes', 'C', 60, '2-3', 9042, '#Vivarium'],
  ['Bengal Monitor', 'Bengal Monitor', 'Varanus bengalensis', 'R', 'Squamata', 'Varanidae', 'Varanus', 'C', 5, '2-4', 9043, '#Lizard Enclosure'],
  ['Water Monitor', 'Water Monitor', 'Varanus salvator', 'R', 'Squamata', 'Varanidae', 'Varanus', 'C', 20, '2-3', 9043, '#Lizard Enclosure'],
  ['Chameleon', 'Indian Chameleon', 'Chamaeleo zeylanicus', 'R', 'Squamata', 'Chamaeleonidae', 'Chamaeleo', 'I', 0.1, '2-6', 9043, '#Lizard Enclosure'],
  ['Bearded Dragon', 'Bearded Dragon', 'Pogona vitticeps', 'R', 'Squamata', 'Agamidae', 'Pogona', 'O', 0.45, '3-8', 9043, '#Lizard Enclosure'],
  ['Leopard Gecko', 'Leopard Gecko', 'Eublepharis macularius', 'R', 'Squamata', 'Eublepharidae', 'Eublepharis', 'I', 0.06, '4-12', 9043, '#Lizard Enclosure'],
  ['Rhinoceros Iguana', 'Rhinoceros Iguana', 'Cyclura cornuta', 'R', 'Squamata', 'Iguanidae', 'Cyclura', 'H', 8, '2-4', 9043, '#Lizard Enclosure'],
  ['Mugger', 'Mugger Crocodile', 'Crocodylus palustris', 'R', 'Crocodylia', 'Crocodylidae', 'Crocodylus', 'C', 60, '2-6', 9044, 'Mugger Pond'],
  ['Saltwater Crocodile', 'Saltwater Crocodile', 'Crocodylus porosus', 'R', 'Crocodylia', 'Crocodylidae', 'Crocodylus', 'C', 200, '2-3', 9044, 'Saltwater Crocodile Pond'],
  ['Gharial', 'Gharial', 'Gavialis gangeticus', 'R', 'Crocodylia', 'Gavialidae', 'Gavialis', 'P', 80, '2-6', 9044, 'Gharial Pool'],
  ['Caiman', 'Spectacled Caiman', 'Caiman crocodilus', 'R', 'Crocodylia', 'Alligatoridae', 'Caiman', 'C', 25, '2-4', 9044, 'Caiman Pool'],

  ['Bullfrog', 'Indian Bullfrog', 'Hoplobatrachus tigerinus', 'A', 'Anura', 'Dicroglossidae', 'Hoplobatrachus', 'I', 0.4, '4-12', 9091, '#Terrarium'],
  ['Gliding Frog', 'Malabar Gliding Frog', 'Rhacophorus malabaricus', 'A', 'Anura', 'Rhacophoridae', 'Rhacophorus', 'I', 0.015, '4-12', 9091, '#Terrarium'],
  ['Toad', 'Asian Common Toad', 'Duttaphrynus melanostictus', 'A', 'Anura', 'Bufonidae', 'Duttaphrynus', 'I', 0.08, '4-12', 9091, '#Terrarium'],
  ['Poison Dart Frog', 'Blue Poison Dart Frog', 'Dendrobates tinctorius', 'A', 'Anura', 'Dendrobatidae', 'Dendrobates', 'I', 0.008, '6-14', 9091, '#Terrarium'],
  ['Axolotl', 'Axolotl', 'Ambystoma mexicanum', 'A', 'Caudata', 'Ambystomatidae', 'Ambystoma', 'C', 0.15, '4-10', 9091, '#Aquarium Tank'],

  ['Mahseer', 'Golden Mahseer', 'Tor putitora', 'T', 'Cypriniformes', 'Cyprinidae', 'Tor', 'O', 8, '6-14', 9092, '#Aquarium Tank'],
  ['Arapaima', 'Arapaima', 'Arapaima gigas', 'T', 'Osteoglossiformes', 'Arapaimidae', 'Arapaima', 'P', 100, '2-4', 9092, '#Aquarium Tank'],
  ['Piranha', 'Red-bellied Piranha', 'Pygocentrus nattereri', 'T', 'Characiformes', 'Serrasalmidae', 'Pygocentrus', 'C', 1.5, '8-14', 9092, '#Aquarium Tank'],
  ['Oscar', 'Oscar', 'Astronotus ocellatus', 'T', 'Cichliformes', 'Cichlidae', 'Astronotus', 'C', 1.4, '4-10', 9092, '#Aquarium Tank'],
  ['Clown Knifefish', 'Clown Knifefish', 'Chitala chitala', 'T', 'Osteoglossiformes', 'Notopteridae', 'Chitala', 'P', 5, '3-8', 9092, '#Aquarium Tank'],
  ['Giant Gourami', 'Giant Gourami', 'Osphronemus goramy', 'T', 'Anabantiformes', 'Osphronemidae', 'Osphronemus', 'H', 6, '3-8', 9092, '#Aquarium Tank'],
  ['Goldfish', 'Goldfish', 'Carassius auratus', 'T', 'Cypriniformes', 'Cyprinidae', 'Carassius', 'O', 0.3, '8-14', 9092, '#Aquarium Tank'],
];
const MORE_CLS = { M: 'mammalia', B: 'aves', R: 'reptilia', A: 'amphibia', T: 'teleostei' };
/* new arrivals with no diet yet (the "No diet" states) */
const MORE_NO_DIET = ['Jaguar', 'Caracal', 'Fennec Fox', 'Golden Lion Tamarin', 'Slow Loris', 'Barking Deer', 'Tapir', 'Pygmy Goat', 'Capybara', 'Two-toed Sloth',
  'Scarlet Macaw', 'Peregrine', 'Grey Heron', 'Crowned Pigeon', 'Zebra Finch', 'Elongated Tortoise', 'King Cobra', 'Leopard Gecko', 'Gliding Frog', 'Oscar'];
/* species that follow another species' base diet (a sharing slot): [follower, owner] */
const MORE_SHARES = [['Bornean Orangutan', 'Sumatran Orangutan'], ["Grévy's Zebra", 'Zebra'], ['Lesser Flamingo', 'Flamingo'], ['Plum-headed Parakeet', 'Alexandrine Parakeet'],
  ['Indian Vulture', 'White-rumped Vulture'], ['Black Swan', 'Mute Swan']];
/* a second home: a ward at the Animal Hospital (Recovery Wards; the Isolation Block for new arrivals), or the Breeding Aviaries */
const MORE_HOSPITAL = ['Tiger', 'Leopard', 'Sloth Bear', 'Small-clawed Otter', 'Bonnet Macaque', 'Chital', 'Sambar', 'Peafowl', 'Black Kite', 'White-rumped Vulture', 'Barn Owl', 'Painted Stork'];
const MORE_ISOLATION = ['Cheetah', 'Red Panda', 'Hyacinth Macaw', 'Penguin'];
const MORE_BREEDING = ['Hyacinth Macaw', 'African Grey', 'Alexandrine Parakeet', 'Golden Pheasant', 'Great Hornbill', 'Budgerigar'];
/* base diets whose amounts differ by sex, by age (years) or by weight (kg) */
const MORE_QSEX = ['Lion', 'Tiger', 'Gorilla', 'Sumatran Orangutan', 'Gaur', 'Nilgai', 'Sambar', 'Mandrill', 'Peafowl'];
const MORE_QAGE = { Elephant: [[[0, 5], [5, 15], [15, null]], [0.35, 0.7, 1]], Rhino: [[[0, 4], [4, 10], [10, null]], [0.4, 0.75, 1]],
  'Sulcata Tortoise': [[[0, 5], [5, 20], [20, null]], [0.4, 0.75, 1]], 'Star Tortoise': [[[0, 3], [3, 10], [10, null]], [0.5, 0.8, 1]] };
const MORE_QWT = { Mugger: [[[0, 40], [40, null]], [0.5, 1]], 'Rock Python': [[[0, 15], [15, null]], [0.4, 1]] };
const MORE_NAMES = ['Raja', 'Rani', 'Shera', 'Bheema', 'Kaveri', 'Ganga', 'Tara', 'Moti', 'Sundari', 'Arjun', 'Lakshmi', 'Kali', 'Hari', 'Champa', 'Bijli', 'Chotu',
  'Meena', 'Rocky', 'Luna', 'Kiwi', 'Mango', 'Pepper', 'Coco', 'Nala', 'Zara', 'Biscuit', 'Toffee', 'Ruby', 'Jasper', 'Amber', 'Indigo', 'Pearl', 'Opal', 'Sky',
  'Sunny', 'Maya', 'Leela', 'Gauri', 'Durga', 'Neel', 'Veer', 'Kesari', 'Bhoomi', 'Asha', 'Disha', 'Kabir', 'Rudra', 'Tulsi', 'Mira', 'Ojas', 'Pinto', 'Juhi',
  'Chandni', 'Badal', 'Megha', 'Suraj', 'Toto', 'Dolly', 'Gopal', 'Heera', 'Isha', 'Jumbo', 'Kamal', 'Laila', 'Munna', 'Noor', 'Panna', 'Rosie', 'Shanti', 'Tiku',
  'Usha', 'Vijay', 'Yamuna', 'Zubin', 'Appu', 'Babli', 'Cheeku', 'Dhruv', 'Ekta', 'Firoz', 'Golu', 'Hira', 'Inder', 'Jai', 'Kiki', 'Lado', 'Mintu', 'Nandi',
  'Olive', 'Pari', 'Queenie', 'Rustam', 'Sona', 'Tipu', 'Uma', 'Vani', 'Whisky', 'Xena', 'Yash', 'Ziggy', 'Aarav', 'Bela', 'Chandan', 'Daisy', 'Elora', 'Freya',
  'Ginger', 'Honey', 'Iris', 'Jasmine', 'Kumkum', 'Lotus', 'Marigold', 'Nimbu', 'Orchid', 'Poppy', 'Rajni', 'Saffron', 'Tamarind', 'Uday', 'Vanilla', 'Willa',
  'Yuvi', 'Zinnia', 'Akash', 'Bholu', 'Chintu', 'Dimple', 'Ember', 'Fudge', 'Goldie', 'Hazelnut', 'Ishaan', 'Jelly', 'Kajal', 'Lavender', 'Mocha', 'Nutty',
  'Oreo', 'Peanut', 'Quill', 'Raisin', 'Sugar', 'Treacle', 'Umber', 'Velvet', 'Walnut', 'Yuki', 'Zest', 'Anaya', 'Basanti', 'Cherry', 'Dhoop', 'Elvis', 'Fern',
  'Guddu', 'Hulk', 'Ivy', 'Jalebi', 'Kulfi', 'Laddoo', 'Malai', 'Nemo', 'Ozzy', 'Paplu', 'Rasgulla', 'Shandy', 'Tiffin', 'Urvi', 'Vikram', 'Wasabi', 'Yoda',
  'Zorro', 'Arya', 'Bagheera', 'Chiku', 'Dusky', 'Echo', 'Flint', 'Gulab', 'Hector', 'Indu', 'Jiggy', 'Koko', 'Lucky', 'Momo', 'Nina', 'Onyx', 'Patch',
  'Rio', 'Scout', 'Tango', 'Ursa', 'Vega', 'Wren', 'Yara', 'Zuri'];

/* foods by diet style: [item, weight]; every name is an item or a mix in the masters (all with nutrients) */
const MORE_POOLS = {
  C: [['Chicken', 5], ['Mutton', 4], ['Fish', 1.5], ['Egg', 0.6]], Cs: [['Chicken', 5], ['Mutton', 1.5], ['Fish', 1.5], ['Egg', 1], ['Mealworm', 1], ['Insect Mix', 1]],
  P: [['Fish', 8], ['Chicken', 1], ['Egg', 0.5]],
  H: [['Carrot', 3], ['Spinach', 3], ['Beans', 2], ['Greens Mix', 3], ['Cucumber', 2], ['Sweet Potato', 1.5], ['Apple', 1], ['Maize', 1]],
  Hb: [['Carrot', 3], ['Sweet Potato', 2.5], ['Banana', 2], ['Watermelon', 2], ['Maize', 2], ['Beans', 1.5], ['Apple', 1.5], ['Spinach', 1], ['Ragi', 1.2], ['Rice', 1]],
  L: [['Spinach', 4], ['Greens Mix', 4], ['Beans', 2.5], ['Cucumber', 2], ['Carrot', 1.5], ['Sweet Potato', 1], ['Papaya', 1]],
  F: [['Fruit Salad', 3], ['Papaya', 3], ['Banana', 2.5], ['Guava', 2], ['Apple', 2], ['Grapes', 1.5], ['Pomegranate', 1], ['Watermelon', 1.5], ['Orange', 1], ['Citrus Mix', 0.8], ['Pineapple', 0.8], ['Sweet Potato', 0.8]],
  O: [['Fruit Salad', 2], ['Banana', 2], ['Apple', 2], ['Carrot', 2], ['Sweet Potato', 2], ['Egg', 0.6], ['Chicken', 1.5], ['Rice', 1.5], ['Greens Mix', 1.5], ['Papaya', 1.5], ['Egg & Rice Mash', 1], ['Mealworm', 0.6], ['Curd', 0.6], ['Maize', 1]],
  I: [['Mealworm', 4], ['Insect Mix', 4], ['Egg', 1], ['Ragi Porridge', 1.5], ['Egg & Rice Mash', 1], ['Banana', 0.5]],
  G: [['Seed Mix', 5], ['Ragi', 2.5], ['Maize', 2], ['Sunflower Seeds', 1.5], ['Rice', 1], ['Spinach', 1], ['Greens Mix', 1], ['Apple', 0.8], ['Carrot', 0.5]],
  N: [['Papaya', 3], ['Banana', 2], ['Grapes', 2], ['Pomegranate', 1.5], ['Ragi Porridge', 2], ['Fruit Salad', 2]],
  flamingo: [['Fish', 3], ['Ragi', 3], ['Carrot', 2], ['Rice', 1]],
  RC: [['Chicken', 4], ['Fish', 3], ['Mutton', 2], ['Egg', 0.5]], RS: [['Chicken', 1]], RK: [['Chicken', 4], ['Fish', 3], ['Mutton', 2]], RP: [['Fish', 10]], RI: [['Mealworm', 4], ['Insect Mix', 3]],
  RL: [['Mealworm', 2], ['Insect Mix', 2], ['Greens Mix', 2], ['Spinach', 1.5], ['Carrot', 1], ['Papaya', 0.5]],
  RH: [['Spinach', 3], ['Greens Mix', 3], ['Cucumber', 2], ['Carrot', 1.5], ['Papaya', 1.5], ['Watermelon', 1], ['Beans', 1.5], ['Guava', 1]],
  RO: [['Fish', 2], ['Spinach', 2], ['Mealworm', 1.5], ['Greens Mix', 2], ['Carrot', 1], ['Banana', 0.5]],
  AC: [['Fish', 3], ['Mealworm', 2]],
  TC: [['Fish', 5], ['Mealworm', 1], ['Chicken', 1]], TP: [['Fish', 8], ['Chicken', 1]], TO: [['Fish', 2], ['Spinach', 2], ['Rice', 1], ['Ragi', 1], ['Mealworm', 1]],
  TH: [['Spinach', 3], ['Cucumber', 2], ['Sweet Potato', 2], ['Greens Mix', 2]],
};
/* grams of food a day per kg^0.75 of body weight, by style; reptiles, amphibians and fish eat a fraction of it */
const MORE_K = { C: 130, P: 120, H: 90, L: 80, F: 100, I: 110, O: 100, G: 80, N: 120 };
const MORE_PREP = { Apple: 'Washed', Banana: 'Peeled', Beans: 'Fresh', Carrot: 'Washed', Chicken: 'Raw', Curd: 'Fresh', Fish: 'Raw', Maize: 'Raw', Milk: 'Boiled',
  Papaya: 'Peeled', Pineapple: 'Peeled', Rice: 'Boiled', Egg: 'Boiled', Spinach: 'Washed', 'Sweet Potato': 'Steamed', Cucumber: 'Washed', Guava: 'Washed',
  Watermelon: 'Fresh', Grapes: 'Washed', Pomegranate: 'Fresh', Ragi: 'Soaked', 'Sunflower Seeds': 'Raw', Mutton: 'Raw', Mealworm: 'Raw', Orange: 'Peeled' };
const MORE_NOTES = {
  C: ['Thaw the meat in the chiller overnight, never at room temperature.', 'Cut on the bone. Weigh every portion.', 'Meat for the fast day goes back to the chiller, not the bin.'],
  P: ['Whole fish, head first. Check every fish is fresh.', 'Thaw the fish in cold water only.'],
  H: ['Wash all produce twice.', 'Cut on the day, not the night before.', 'Roots scrubbed, not peeled.'],
  L: ['Fresh greens only; nothing wilted.', 'Wash the greens twice and shake them dry.'],
  F: ['Fruit at room temperature. Remove seeds and stones.', 'Cut the fruit just before it goes out.'],
  I: ['Count the live feed; do not scoop.', 'Dust the insects with calcium powder.'],
  O: ['Mix the bowl so the favourites are not picked out first.', 'Boil eggs hard; peel them for the small ones.'],
  G: ['Seed in a separate dish from the fruit.', 'Sieve the seed mix for dust.'],
  N: ['Mash to a smooth wet mix. Make it fresh for each feed.'],
};
const MORE_SITE_NOTES = ['Scatter the food across the enclosure.', 'Feed in the night house.', 'Hang the fruit high; they do not feed on the floor.', 'Collect what is left by 5 PM.',
  'Feed at dusk; they hide in daylight.', 'Use the feeding pole; do not go in.', 'Feed from the platform during the keeper talk.', 'Two bowls, far apart, so the shy ones eat.',
  'Put the food in the shade.', 'Weigh the leftovers and write them on the sheet.'];

function moreRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function moreDemo(t, D0, { mkPlan, ev, at }) {
  const R = moreRng(20261205), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const itemOf = id => D0.items.find(x => x.id === id);
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const wpick = (pool, not = []) => { const p = pool.filter(([n]) => !not.includes(n)); if (!p.length) return null; let s = p.reduce((x, [, w]) => x + w, 0) * R(); for (const [n, w] of p) { s -= w; if (s <= 0) return n; } return p[p.length - 1][0]; };
  const d = n => addDays(t, n);
  const round = (v, s) => Math.round(v / s) * s;

  /* ---------- sections, species ---------- */
  MORE_SECTIONS.forEach(([id, name, site]) => D0.sections.push({ id, name, site }));
  const secSite = Object.fromEntries(MORE_SECTIONS.map(([id, , site]) => [id, site]));
  const S = MORE_SPECIES.map(([short, name, sci, c, order, family, genus, style, kg, grp, sec, encName], i) => ({ id: 900001 + i, short, name, sci, cls: MORE_CLS[c], c, order, family, genus, style, kg, grp: grp.split('-').map(Number), sec, encName, encs: [], main: [], animals: [], plans: [] }));
  const byShort = Object.fromEntries(S.map(s => [s.short, s]));
  S.forEach(s => D0.species.push({ id: s.id, name: s.name, sci: s.sci, cls: s.cls, order: s.order, family: s.family, genus: s.genus }));

  /* ---------- enclosures and animals ---------- */
  let encId = 40000, aniId = 4000000;
  const secCount = {}, taken = new Set(D0.animals.map(a => a.name).filter(Boolean)), names = shuffle([...new Set(MORE_NAMES)].filter(n => !taken.has(n))); let nameAt = 0;
  /* every name once; when they run out, a name with "II" */
  const nextName = () => nameAt < names.length ? names[nameAt++] : `${names[nameAt++ % names.length]} II`;
  const life = s => s.c === 'R' ? (s.order === 'Testudines' ? 80 : s.order === 'Crocodylia' ? 60 : 20) : s.c === 'A' ? 10 : s.c === 'T' ? 15
    : s.c === 'B' ? (s.order === 'Psittaciformes' ? 40 : s.kg > 20 ? 35 : 18) : s.kg >= 500 ? 55 : s.family === 'Hominidae' ? 45 : s.kg >= 40 ? 22 : 12;
  const uShare = { M: 0.04, B: 0.25, R: 0.3, A: 0.6, T: 0.6 };
  const newEnc = (s, sec, name) => { const e = { id: ++encId, name, section: sec, sp: s.id }; D0.enclosures.push(e); s.encs.push(e); return e; };
  const encNameFor = (s, sec, word, k) => word.startsWith('#') ? `${word.slice(1)} ${secCount[sec] = (secCount[sec] || 0) + 1}` : `${word} ${k}`;
  const wtRound = w => w >= 10 ? Math.round(w) : w >= 1 ? Math.round(w * 10) / 10 : Math.round(w * 1000) / 1000;
  const newAnimal = (s, e, ageM = null) => {
    const sex = R() < uShare[s.c] ? 'u' : R() < 0.5 ? 'm' : 'f';
    const L = life(s) * 12, age = ageM != null ? ageM : ri(14, Math.max(20, Math.round(L * 0.7)));
    const grow = Math.min(1, age / Math.max(12, L * 0.15));
    const a = { id: ++aniId, sp: s.id, enc: e.id, sex, name: R() < 0.2 && nameAt < names.length ? nextName() : '', ageM: age, wt: wtRound(s.kg * (0.85 + R() * 0.3) * (sex === 'm' ? 1.08 : 1) * Math.max(0.15, grow)) };
    D0.animals.push(a); s.animals.push(a); return a;
  };
  S.forEach(s => {
    const n = ri(s.grp[0], s.grp[1]), ex = [MORE_HOSPITAL.includes(s.short) && 9051, MORE_ISOLATION.includes(s.short) && 9052, MORE_BREEDING.includes(s.short) && 9024].filter(Boolean);
    const room = 3 - ex.length, nMain = Math.min(room, n >= 10 ? (R() < 0.5 ? 3 : 2) : n >= 6 ? 2 : n >= 4 && R() < 0.35 ? 2 : 1);
    for (let k = 1; k <= nMain; k++) s.main.push(newEnc(s, s.sec, encNameFor(s, s.sec, s.encName, k)));
    const exE = ex.map(sec => newEnc(s, sec, sec === 9051 ? `#Recovery Ward` : sec === 9052 ? '#Isolation Pen' : '#Breeding Aviary')).map(e => { e.name = encNameFor(s, e.section, e.name, 0); return e; });
    const inEx = exE.length ? Math.max(Math.min(exE.length, n - 1), Math.min(exE.length * 2, n - 2)) : 0;
    for (let i = 0; i < n - inEx; i++) newAnimal(s, s.main[i % s.main.length]);
    for (let i = 0; i < inEx; i++) newAnimal(s, exE[i % exE.length]);
  });
  const sitesOf = s => [...new Set(s.encs.map(e => secSite[e.section]))];
  const named = (s, a, n) => { if (!a.name) a.name = n || nextName(); return a; };

  /* ---------- feeds: a day's food from the species' style and size ---------- */
  const SNAKES = ['Pythonidae', 'Boidae', 'Elapidae'];
  const sz = s => s.kg < 0.5 ? 0 : s.kg < 8 ? 1 : s.kg < 150 ? 2 : 3;
  const CHOP = ['Diced 1 cm', 'Cubes 2 cm', 'Chunks 5 cm', 'Whole'];
  const MIXES = new Set(MIX_RAW.map(m => m[1]));
  function cutFor(n, z) {
    if (MIXES.has(n) || ['Rice', 'Ragi', 'Milk', 'Curd'].includes(n)) return '';
    if (['Mealworm', 'Sunflower Seeds', 'Maize'].includes(n)) return 'Whole';
    if (n === 'Fish') return z === 0 ? 'Diced 1 cm' : 'Whole';
    if (n === 'Egg') return z === 0 ? 'Diced 1 cm' : z === 1 ? 'Halved' : 'Whole';
    if (n === 'Spinach') return z <= 1 ? 'Shredded' : 'Leaves';
    if (n === 'Beans') return z === 0 ? 'Diced 1 cm' : 'Whole';
    if (n === 'Grapes') return z === 0 ? 'Halved' : 'Whole';
    if (n === 'Watermelon') return z === 3 ? 'Halved' : CHOP[Math.min(z, 2)];
    if (['Chicken', 'Mutton'].includes(n)) return z === 3 ? 'Chunks 5 cm' : CHOP[z];
    return CHOP[z];
  }
  const prepFor = (n, s) => MIXES.has(n) ? 'Mixed' : n === 'Ragi' ? (s.c === 'B' ? 'Soaked' : 'Cooked') : n === 'Egg' && s.c === 'R' ? 'Raw' : MORE_PREP[n] || 'Fresh';
  const poolOf = s => {
    if (s.family === 'Phoenicopteridae') return MORE_POOLS.flamingo;
    if (s.c === 'R' && SNAKES.includes(s.family)) return MORE_POOLS.RS;
    if (s.c === 'R' && s.order === 'Crocodylia' && s.style === 'C') return MORE_POOLS.RK;
    if (s.c === 'R' && s.style === 'O' && s.order === 'Squamata') return MORE_POOLS.RL;
    if (s.c === 'R') return MORE_POOLS['R' + (s.style === 'C' ? 'C' : s.style === 'P' ? 'P' : s.style === 'I' ? 'I' : s.style === 'O' ? 'O' : 'H')];
    if (s.c === 'A') return s.style === 'C' ? MORE_POOLS.AC : MORE_POOLS.RI;
    if (s.c === 'T') return MORE_POOLS['T' + (s.style === 'C' ? 'C' : s.style === 'P' ? 'P' : s.style === 'H' ? 'H' : 'O')];
    if (s.style === 'C') return s.kg < 15 ? MORE_POOLS.Cs : MORE_POOLS.C;
    if (s.style === 'H') return s.kg >= 150 ? MORE_POOLS.Hb : MORE_POOLS.H;
    return MORE_POOLS[s.style] || MORE_POOLS.O;
  };
  /* the day's bands: [band, share, items, days?, every?] */
  function schedOf(s) {
    const night = [9071, 9072, 9073].includes(s.sec);
    if (s.c === 'R') {
      if (SNAKES.includes(s.family)) return [[3, 1, 1, null, s.kg >= 20 ? 14 : 7]];
      if (s.order === 'Crocodylia') return [[3, 1, 2, 34]];
      if (s.family === 'Varanidae') return [[3, 1, 2, WK.mwf]];
      if (s.style === 'I') return [[3, 1, 2, WK.mwf]];
      return s.style === 'O' ? [[3, 1, 3]] : [[2, 1, 4]];
    }
    if (s.c === 'A') return [[4, 1, 2, s.style === 'C' ? WK.tts : WK.mwf]];
    if (s.c === 'T') return s.style === 'C' || s.style === 'P' ? (s.kg >= 5 ? [[3, 1, 2, WK.mwf]] : [[2, 0.5, 2], [4, 0.5, 1]]) : [[2, 0.5, 2], [4, 0.5, 2]];
    if (night) return [[4, 1, s.style === 'C' ? 2 : 3]];
    if (s.style === 'C') return s.c === 'B' ? [[3, 1, 2, s.genus === 'Gyps' ? 85 : 63]] : s.family === 'Felidae' && s.kg >= 30 ? [[4, 1, 2, 63]] : s.kg >= 15 ? [[4, 1, 2]] : [[2, 0.45, 2], [4, 0.55, 2]];
    if (s.style === 'P') return [[2, 0.5, 2], [4, 0.5, 1]];
    if (s.style === 'H') return s.kg >= 150 ? [[2, 0.4, 3], [3, 0.25, 2], [4, 0.35, 3]] : [[2, 0.5, 3], [4, 0.5, 2]];
    if (s.style === 'L') return [[2, 0.4, 3], [3, 0.25, 2], [4, 0.35, 2]];
    if (s.style === 'F') return s.c === 'B' ? [[1, 0.5, 3], [4, 0.5, 2]] : [[2, 0.55, 3], [4, 0.45, 3]];
    if (s.style === 'O') return s.order === 'Primates' ? [[2, 0.4, 3], [3, 0.2, 2], [4, 0.4, 3]] : [[2, 0.5, 3], [4, 0.5, 2]];
    if (s.style === 'G') return s.c === 'B' ? [[1, 0.55, 3], [4, 0.45, 2]] : [[2, 0.5, 2], [4, 0.5, 2]];
    if (s.style === 'N') return [[1, 0.35, 2], [3, 0.3, 2], [4, 0.35, 2]];
    return [[2, 0.5, 2], [4, 0.5, 2]];
  }
  const daily = s => (MORE_K[s.style] || 100) * Math.pow(s.kg, 0.75) * (s.c === 'R' ? (s.style === 'H' || s.style === 'O' ? 0.25 : 0.12) : s.c === 'A' ? 0.4 : s.c === 'T' ? 0.25 : 1);
  const nDays = m => [...Array(7)].filter((_, i) => m & (1 << i)).length;
  /* a feed line as {n, g (grams, ml or pieces), prep, cut, days, x} */
  function baseFeeds(s) {
    const pool = poolOf(s), z = sz(s), T = daily(s), used = [];
    const feeds = schedOf(s).map(([b, share, nIt, days, every]) => {
      const per = share * T * (every || (days ? 7 / nDays(days) : 1));
      const names = []; for (let k = 0; k < nIt; k++) { const n = wpick(pool, [...names, ...(pool.length > nIt + 2 ? used : [])]) || wpick(pool, names); if (n && !names.includes(n)) names.push(n); }
      used.push(...names);
      const w = names.map(n => (pool.find(p => p[0] === n) || [n, 1])[1] * (0.7 + R() * 0.6)), tw = w.reduce((a, b) => a + b, 0);
      const items = names.map((n, i) => ({ n, g: per * w[i] / tw, prep: prepFor(n, s), cut: SNAKES.includes(s.family) ? 'Whole' : cutFor(n, z), days: days || WK.all, x: every ? { every, from: -ri(1, every - 1) } : {} }));
      return { b, items };
    });
    /* eggs on some days only; now and then a cadence or an alternative */
    feeds.forEach(f => f.items.forEach(l => {
      if (l.n === 'Egg' && l.days === WK.all && !l.x.every) { const r = R(); if (r < 0.35) l.days = WK.monThu; else if (r < 0.6) l.days = WK.mwf; else if (r < 0.75) l.x = { every: ri(3, 10), from: -ri(1, 2) }; else if (r < 0.82) l.x = { monthly: pick([1, 15]) }; }
      if (l.n === 'Fish' && s.style === 'O' && R() < 0.5) l.days = WK.tts;
    }));
    const FRUIT = ITEM_CATS[0][1].Fruit, VEG = ITEM_CATS[0][1].Vegetable, produce = l => (FRUIT.includes(l.n) || VEG.includes(l.n)) && !l.x.every && !l.x.monthly;
    const alt = feeds.find(f => f.items.length >= 3 && f.items.some(produce));
    if (alt && ['F', 'O', 'H', 'L'].includes(s.style) && s.c !== 'R' && R() < 0.25) {
      const first = [...alt.items].reverse().find(produce);
      const sub = pick((FRUIT.includes(first.n) ? ['Guava', 'Papaya', 'Apple', 'Pomegranate', 'Banana'] : ['Sweet Potato', 'Carrot', 'Beans', 'Cucumber']).filter(n => !alt.items.some(l => l.n === n)));
      if (sub) { first.x = { alt: 'a1' }; alt.items.push({ ...first, n: sub, prep: prepFor(sub, s), cut: cutFor(sub, z), x: { alt: 'a1' } }); }
    }
    return feeds;
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  const scale = (f, k) => { f.forEach(x => x.items.forEach(l => { l.g *= k; })); return f; };
  const hasN = (f, n) => f.some(x => x.items.some(l => l.n === n));
  /* an added food: tiny animals get the egg mash, not an egg; a food already in the feed gets more, not a second line */
  const addLine = (s, f, b, n, g, extra = {}) => { let x = f.find(y => y.b === b); if (!x) { x = { b, items: [] }; f.push(x); f.sort((p, q) => p.b - q.b); }
    if (n === 'Egg' && s.kg < 0.5) n = 'Egg & Rice Mash';
    const have = x.items.find(l => l.n === n); if (have) { have.g += g; return f; }
    x.items.push({ n, g: n === 'Egg' ? Math.max(25, g) : Math.max(1, g), prep: prepFor(n, s), cut: cutFor(n, sz(s)), days: WK.all, x: {}, ...extra }); return f; };
  const dropN = (f, list) => { f.forEach(x => { const keep = x.items.filter(l => !list.includes(l.n)); if (keep.length) x.items = keep; }); return f; };
  const soften = f => { f.forEach(x => x.items.forEach(l => { if (!MIXES.has(l.n) && !['Chicken', 'Mutton', 'Fish', 'Mealworm', 'Rice', 'Ragi', 'Milk', 'Curd'].includes(l.n)) { l.prep = l.n === 'Egg' ? 'Boiled' : pick(['Mashed', 'Steamed']); l.cut = l.prep === 'Mashed' ? '' : 'Diced 1 cm'; } })); return f; };
  const totalG = f => f.reduce((a, x) => a + x.items.reduce((b, l) => b + l.g, 0), 0);
  const firstBand = f => f[0].b;
  /* grams → [qty, unit]: pieces for eggs, ml/ltr for milk and curd, kg from a kilo up */
  const qOf = (n, g) => {
    if (n === 'Egg') return [Math.max(1, Math.round(g / 50)), 'pcs'];
    const liq = n === 'Milk' || n === 'Curd';
    if (g >= 1000) return [g >= 5000 ? Math.round(g / 500) / 2 : Math.round(g / 250) / 4, liq ? 'ltr' : 'kg'];
    return [g >= 100 ? round(g, 10) : g >= 20 ? round(g, 5) : Math.max(1, Math.round(g)), liq ? 'ml' : 'g'];
  };
  const toRows = f => f.filter(x => x.items.length).map(x => [x.b, x.items.map(l => { const [q, u] = qOf(l.n, l.g); return [l.n, q, u, l.prep, l.cut, l.days, l.x]; })]);

  /* ---------- the plans ---------- */
  let pid = 1000;
  const rows = [];   /* [row, species, kind tag] */
  const noDiet = new Set(MORE_NO_DIET), slotOf = Object.fromEntries(MORE_SHARES.map(([f, o]) => [f, o]));
  const jWord = s => s.c === 'B' ? 'Chick' : s.c === 'R' ? 'Hatchling' : s.order === 'Carnivora' ? 'Cub' : s.family === 'Cervidae' ? 'Fawn'
    : ['Artiodactyla', 'Perissodactyla', 'Proboscidea'].includes(s.order) ? 'Calf' : s.order === 'Primates' ? 'Infant' : 'Juvenile';
  const meta = (o = {}) => ({ made: -30, ...o });
  /* a derived diet that rounds to exactly its base gets one food more (or more of its first), so it never reads as a copy */
  const differ = (s, f) => { if (JSON.stringify(toRows(f)) !== JSON.stringify(toRows(s.base))) return;
    const n = (poolOf(s).find(([x]) => !hasN(f, x)) || [])[0]; if (n) addLine(s, f, f[f.length - 1].b, n, totalG(f) * 0.06); else f[0].items[0].g *= 1.3; };
  const add = (s, name, scope, ref, k, feeds, m, tag) => { if (feeds && s.base && tag !== 'base') differ(s, feeds); const id = ++pid; const row = [id, name, s.id, scope, ref, k, feeds ? toRows(feeds) : null, m]; rows.push({ row, s, tag, feeds }); s.plans.push(row); return id; };
  const base = {};
  /* bases (Year-Round, species-wide) */
  S.forEach(s => {
    if (noDiet.has(s.short) || slotOf[s.short]) return;
    const f = baseFeeds(s); s.base = f;
    const m = meta({ made: -ri(70, 420), note: pick(MORE_NOTES[s.style] || MORE_NOTES.O), site: R() < 0.7 ? pick(MORE_SITE_NOTES) : '' });
    if (MORE_QSEX.includes(s.short)) m.qmode = ['sex', null, null, [round(1.1 + R() * 0.15, 0.05), round(0.85 + R() * 0.07, 0.05)]];
    if (MORE_QAGE[s.short]) m.qmode = ['age', 'years', ...MORE_QAGE[s.short]];
    if (MORE_QWT[s.short]) m.qmode = ['weight', 'kg', ...MORE_QWT[s.short]];
    base[s.short] = add(s, `Year Round ${s.short} Diet`, 'species', null, {}, f, m, 'base');
  });
  /* sharing slots: these species follow another species' base */
  MORE_SHARES.forEach(([fol, own]) => { const s = byShort[fol]; s.slot = add(s, '', 'species', null, {}, null, { shareOf: base[own], made: -ri(20, 90), adopt: true }, 'slot'); });

  const withDiet = S.filter(s => s.base);
  const used = new Map(withDiet.map(s => [s.id, { n: 0, age: false, wt: false, seasons: [], names: new Set() }]));
  const U = s => used.get(s.id);
  const SEASONS = { Winter: ['12-01', '02-28'], Summer: ['04-01', '06-10'], Monsoon: ['06-15', '09-30'], Breeding: null };
  const breedWin = s => s.c === 'B' || s.c === 'R' ? ['02-01', '03-31'] : ['09-01', '11-10'];
  const doy = md => { const [m, dd] = md.split('-').map(Number); return [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m - 1] + dd; };
  const span = ([a, b]) => { const x = doy(a), y = doy(b); return y >= x ? [[x, y]] : [[x, 365], [1, y]]; };
  const overlaps = (w1, w2) => span(w1).some(([a, b]) => span(w2).some(([c, e]) => a <= e && c <= b));
  const tbWindow = kind => kind === 'active' ? [d(-ri(3, 30)), d(ri(7, 45))] : kind === 'later' ? [d(ri(3, 12)), d(ri(25, 55))] : [d(-ri(60, 120)), d(-ri(8, 30))];
  const madeFor = (win, base0 = -ri(5, 150)) => win && win[0] < t ? Math.min(base0, Math.round((new Date(win[0] + 'T12:00') - new Date(t + 'T12:00')) / 864e5) - 1) : base0;
  const okName = (s, n) => { if (U(s).names.has(n) || s.plans.some(r => r[1] === n)) return false; U(s).names.add(n); return true; };

  /* site-wide: the hospital and breeding-centre diets */
  withDiet.forEach(s => {
    const fs = clone(s.base);
    if (MORE_HOSPITAL.includes(s.short)) { soften(scale(fs, 0.85)); if (s.style === 'C' || s.style === 'P') addLine(s, fs, firstBand(fs), 'Chicken Stew', totalG(fs) * 0.15); else addLine(s, fs, firstBand(fs), 'Egg & Rice Mash', totalG(fs) * 0.12);
      add(s, `Hospital ${s.short} Diet`, 'site', 211, {}, fs, meta({ made: -ri(10, 120), reason: 'Recovery', remarks: 'Soft, easy food for animals on the wards.', site: 'Ward keeper only. Note what is eaten on the ward sheet.' }), 'site'); U(s).n++; }
    else if (MORE_ISOLATION.includes(s.short)) { scale(dropN(fs, ['Watermelon', 'Pineapple', 'Grapes']), 0.9);
      add(s, `Quarantine ${s.short} Diet`, 'site', 211, {}, fs, meta({ made: -ri(5, 40), reason: 'Quarantine', remarks: 'New arrivals: the base diet without treats while they settle.', site: 'Quarantine keeper only. Wash the bowls separately.' }), 'site'); U(s).n++; }
    if (MORE_BREEDING.includes(s.short)) { const fb = scale(clone(s.base), 1.2); if (!hasN(fb, 'Egg')) addLine(s, fb, fb[fb.length - 1].b, 'Egg', totalG(fb) * 0.08, { days: WK.mwf });
      const seasonal = R() < 0.4, k = seasonal ? { from: '01-15', to: '05-15', rec: true } : {};
      add(s, `Breeding Centre ${s.short} Diet`, 'site', 47, k, fb, meta({ made: -ri(20, 200), reason: 'Breeding', remarks: 'More protein for the pairs in the breeding aviaries.' }), 'site'); U(s).n++; }
  });

  /* species-wide groups and windows, then enclosures and animals, each to a quota, over the species in a shuffled order */
  const order = shuffle(withDiet);
  const take = (n, ok, make) => { let c = 0; for (const s of order) { if (c >= n) break; if (U(s).n >= 4 || !ok(s)) continue; if (make(s) !== false) { U(s).n++; c++; } } return c; };
  const females = s => s.animals.filter(a => a.sex === 'f');
  const males = s => s.animals.filter(a => a.sex === 'm');
  /* Combined: females in the breeding season */
  take(4, s => (s.c === 'M' || s.c === 'B') && females(s).length >= 1 && s.animals.length >= 3, s => {
    const w = breedWin(s), fs = scale(clone(s.base), 1.25); addLine(s, fs, fs[fs.length - 1].b, s.style === 'C' || s.style === 'P' ? 'Egg' : s.c === 'B' ? 'Insect Mix' : 'Curd', totalG(fs) * 0.06, { days: WK.mwf });
    U(s).seasons.push({ w, sex: 'female' });
    add(s, `Breeding Female ${s.short} Diet`, 'species', null, { sex: 'female', from: w[0], to: w[1], rec: true }, fs, meta({ made: -ri(30, 300), reason: 'Breeding', remarks: 'Extra protein for the females through the breeding season.' }), 'combined');
  });
  /* Sex-Based: one sex its own diet */
  take(10, s => (s.c === 'M' || s.c === 'B') && s.animals.length >= 3 && females(s).length && males(s).length, s => {
    const fem = R() < 0.6, fs = scale(clone(s.base), fem ? 1.2 : 1.12);
    if (fem) addLine(s, fs, firstBand(fs), s.style === 'C' || s.style === 'P' ? 'Egg' : s.style === 'G' ? 'Ragi' : 'Curd', totalG(fs) * 0.07);
    else dropN(fs, ['Banana', 'Maize']);
    add(s, `${fem ? 'Female' : 'Male'} ${s.short} Diet`, 'species', null, { sex: fem ? 'female' : 'male' }, fs, meta({ made: -ri(15, 250), reason: fem ? (s.c === 'M' ? pick(['Lactation', 'Gestation']) : 'Breeding') : pick(['Breeding', 'Weight Management']),
      remarks: fem ? (s.c === 'M' ? 'More for the females while they rear young.' : 'More for the females while they lay.') : 'The males run heavier; less sugar, more bulk.' }), 'sex');
  });
  /* Age-Based: the young (and a few seniors) */
  let seniorAge = 0;
  take(12, s => s.c !== 'A' && s.c !== 'T' && s.animals.length >= 3 && !U(s).wt, s => {
    const old = seniorAge < 2 && life(s) >= 20 && R() < 0.3, word = old ? 'Senior' : jWord(s);
    const big = life(s) >= 40 && !old, tg = old ? ['age', 15, null, 'years'] : big ? ['age', 0, 3, 'years'] : ['age', 0, 12, 'months'];
    const name = `${word} ${s.short} Diet`; if (!okName(s, name)) return false;
    if (old) { seniorAge++; s.animals.slice(0, 2).forEach(a => { a.ageM = Math.max(a.ageM, 190 + ri(0, 60)); }); }
    else s.animals.slice(-ri(1, 2)).forEach(a => { a.ageM = big ? ri(6, 30) : ri(2, 10); a.wt = wtRound(s.kg * (big ? 0.2 : 0.15)); });
    const fs = old ? soften(scale(clone(s.base), 0.9)) : scale(clone(s.base), big ? 0.45 : 0.35);
    if (!old) { fs.forEach(x => x.items.forEach(l => { if (l.cut && l.cut !== 'Whole') l.cut = 'Diced 1 cm'; else if (l.cut === 'Whole' && l.n !== 'Mealworm') l.cut = 'Cubes 2 cm'; }));
      addLine(s, fs, firstBand(fs), s.c === 'M' ? 'Milk' : s.c === 'B' ? 'Egg & Rice Mash' : s.style === 'H' ? 'Greens Mix' : s.style === 'C' && !SNAKES.includes(s.family) ? 'Fish' : 'Mealworm', totalG(fs) * 0.15); }
    U(s).age = true;
    add(s, name, 'species', null, { target: tg }, fs, meta({ made: -ri(20, 260), reason: old ? 'Senior' : 'Juvenile', remarks: old ? 'Softer food for the older animals.' : `${word === 'Calf' ? 'Calves' : word + 's'} up to ${tg[2]} ${tg[3]}.`,
      note: old ? 'Steam the roots soft.' : 'Dice small; the young choke on big pieces.' }), 'age');
  });
  /* Weight-Based: the heavy ones, or the light ones */
  take(8, s => (s.c === 'M' || s.c === 'R' || s.c === 'B') && s.kg >= 1 && s.animals.length >= 3 && !U(s).age, s => {
    const heavy = R() < 0.65, lim = heavy ? (s.kg >= 10 ? Math.round(s.kg * 1.1) : Math.round(s.kg * 11) / 10) : (s.kg >= 10 ? Math.round(s.kg * 0.85) : Math.round(s.kg * 8.5) / 10);
    const name = `${heavy ? 'Heavyweight' : 'Lightweight'} ${s.short} Diet`; if (!okName(s, name)) return false;
    const a = pick(s.animals.filter(x => x.ageM >= 24) .concat(s.animals.slice(0, 1))); a.wt = wtRound(heavy ? lim * 1.12 : lim * 0.85);
    const fs = heavy ? dropN(scale(clone(s.base), 0.85), ['Banana', 'Maize', 'Rice', 'Sunflower Seeds', 'Mutton']) : scale(clone(s.base), 1.2);
    U(s).wt = true;
    add(s, name, 'species', null, { target: heavy ? ['weight', lim, null, 'kg'] : ['weight', 0, lim, 'kg'] }, fs, meta({ made: -ri(20, 200), reason: heavy ? 'Weight Management' : 'Underweight animal',
      remarks: heavy ? `Lighter food for animals of ${lim} kg and over.` : `More food for animals under ${lim} kg.`, site: 'Weigh monthly and move them to the right diet.' }), 'weight');
  });
  /* Seasonal: winter, summer, monsoon, breeding (never two that overlap) */
  const SEAS_REM = { Winter: 'More energy for the cold months.', Summer: 'Water-rich food for the hot months.', Monsoon: 'Fresh monsoon greens while they are cheap.', Breeding: 'More protein for the breeding season.' };
  take(24, () => true, s => {
    const opts = shuffle(Object.keys(SEASONS)).filter(k => { const w = k === 'Breeding' ? breedWin(s) : SEASONS[k]; return !U(s).seasons.some(x => !x.sex && overlaps(x.w, w)) && !s.plans.some(r => r[1] === `${k} ${s.short} Diet`); });
    if (!opts.length) return false;
    const k = opts[0], w = k === 'Breeding' ? breedWin(s) : SEASONS[k], fs = clone(s.base);
    if (k === 'Winter') { scale(fs, 1.15); if (s.c === 'M' && !['C', 'P'].includes(s.style) && !hasN(fs, 'Sweet Potato')) addLine(s, fs, fs[fs.length - 1].b, 'Sweet Potato', totalG(fs) * 0.1); else if (s.style === 'C') addLine(s, fs, fs[fs.length - 1].b, 'Egg', totalG(fs) * 0.05, { days: WK.mwf }); }
    if (k === 'Summer') { scale(fs, 0.9); if (!['C', 'P', 'I'].includes(s.style) && s.c !== 'T') addLine(s, fs, firstBand(fs), s.c === 'B' && s.kg < 1 ? 'Cucumber' : 'Watermelon', totalG(fs) * 0.15); }
    if (k === 'Monsoon') { if (!['C', 'P', 'I'].includes(s.style) && s.c !== 'T') addLine(s, fs, firstBand(fs), hasN(fs, 'Spinach') ? 'Greens Mix' : 'Spinach', totalG(fs) * 0.12); scale(fs, 1.05); }
    if (k === 'Breeding') { scale(fs, 1.2); if (!hasN(fs, 'Egg') && s.c !== 'T' && s.c !== 'A') addLine(s, fs, fs[fs.length - 1].b, 'Egg', totalG(fs) * 0.06, { days: WK.mwf }); }
    U(s).seasons.push({ w });
    add(s, `${k} ${s.short} Diet`, 'species', null, { from: w[0], to: w[1], rec: true }, fs, meta({ made: -ri(40, 380), reason: k === 'Breeding' ? 'Breeding' : k, remarks: SEAS_REM[k] }), 'seasonal');
  });
  /* Time-Bound, species-wide: in force now, starting later, or already over */
  const TB = [['Trial', 'Trial Diet', 'A trial of the new mix before it goes into the base diet.'], ['Transition', 'Transition', 'Moving them onto the new feed a little at a time.'],
    ['Light', 'Weight Management', 'Lighter food for a few weeks, then we weigh them again.'], ['Dry Season', 'Dry season', 'Extra water-rich food while the pasture is dry.'],
    ['Pre-release', 'Pre-release conditioning', 'Wild-type food before the release.'], ['Enrichment', 'Enrichment', 'Food scattered and hidden for a few weeks.']];
  const tbKinds = ['active', 'active', 'later', 'active', 'over', 'later', 'active', 'over', 'active', 'later', 'over'];
  let tbi = 0;
  take(11, () => true, s => {
    const [lead, reason, rem] = TB[tbi % TB.length], name = `${lead} ${s.short} Diet`; if (!okName(s, name)) return false;
    const kind = tbKinds[tbi++ % tbKinds.length], win = tbWindow(kind), fs = clone(s.base);
    if (lead === 'Light') dropN(scale(fs, 0.75), ['Banana', 'Maize', 'Rice', 'Sunflower Seeds', 'Mutton']); else if (lead === 'Dry Season') addLine(s, fs, firstBand(fs), s.style === 'C' || s.style === 'P' ? 'Fish' : 'Cucumber', totalG(fs) * 0.12); else scale(fs, 0.95 + R() * 0.1);
    if (lead === 'Trial' && !['C', 'P'].includes(s.style)) addLine(s, fs, fs[fs.length - 1].b, s.style === 'G' ? 'Seed Mix' : s.style === 'I' ? 'Insect Mix' : 'Greens Mix', totalG(fs) * 0.1);
    add(s, name, 'species', null, { from: win[0], to: win[1] }, fs, meta({ made: madeFor(win), reason, remarks: rem }), 'timebound');
  });
  /* Enclosure-wide: one enclosure of a species with two or more */
  const ENC = [['Light', 'Weight Management', 'Lighter food for this enclosure for a few weeks.', true], ['Shared Exhibit', 'Shared Enclosure', 'They share the exhibit with another species; food on two levels.', false],
    ['Bachelor Group', 'Behavioral', 'The young males together: more bulk, less competition at the bowl.', false], ['Enrichment', 'Enrichment', 'Food hidden in feeders and logs.', false]];
  let ei = 0;
  take(20, s => s.main.length >= 2, s => {
    const [lead, reason, rem, dated] = ENC[ei % ENC.length], e = s.main[1 + (ei % (s.main.length - 1))], name = `${lead} ${s.short} Diet`; if (!okName(s, name)) return false;
    ei++;
    const fs = clone(s.base);
    if (lead === 'Light') dropN(scale(fs, 0.75), ['Banana', 'Maize', 'Rice', 'Sunflower Seeds']); else if (lead === 'Bachelor Group') scale(fs, 1.1); else { scale(fs, 1); const l = fs[0].items[0]; l.g *= 0.8; }
    if (lead === 'Enrichment' && !['C', 'P'].includes(s.style)) addLine(s, fs, fs[fs.length - 1].b, s.style === 'G' ? 'Sunflower Seeds' : s.style === 'I' ? 'Mealworm' : 'Pomegranate', totalG(fs) * 0.05);
    const win = dated ? tbWindow(R() < 0.75 ? 'active' : 'over') : null;
    add(s, name, 'enclosure', e.id, dated ? { from: win[0], to: win[1] } : {}, fs, meta({ made: madeFor(win), reason, remarks: rem.replace('this enclosure', e.name) }), 'enclosure');
  });
  /* Animal-wide: one animal, by name */
  const AN = [['Senior', 'Senior', false], ['Post-op', 'Post-op recovery', true], ['Underweight', 'Underweight animal', false], ['Medicated', 'Medication delivery', true], ['Hand-rearing', 'Juvenile', true], ['Soft Food', 'Chronic Illness', false]];
  let ai = 0;
  take(18, s => s.animals.length >= 2 && s.c !== 'T' && s.c !== 'A', s => {
    const [lead, reason, dated] = AN[ai % AN.length], name = `${lead} ${s.short} Diet`;
    if (lead === 'Hand-rearing' && s.c === 'R') return false;
    if (!okName(s, name)) return false;
    ai++;
    const a = named(s, s.animals.find(x => s.main.some(e => e.id === x.enc)) || s.animals[0]);
    let fs = clone(s.base), rem = '', note = '';
    if (lead === 'Senior') { a.ageM = Math.max(a.ageM, Math.round(life(s) * 12 * 0.85)); soften(scale(fs, 0.9)); rem = `${a.name} is getting old; softer food, a little less of it.`; note = 'Serve the mash slightly warm.'; }
    if (lead === 'Post-op') { soften(scale(fs, 0.7)); addLine(s, fs, firstBand(fs), s.style === 'C' || s.style === 'P' ? 'Chicken Stew' : 'Egg & Rice Mash', totalG(fs) * 0.2); rem = `${a.name} had surgery; soft food for two weeks.`; note = 'No whole pieces.'; }
    if (lead === 'Underweight') { scale(fs, 1.3); a.wt = wtRound(s.kg * 0.72); rem = `${a.name} is under weight; more food until back to normal.`; }
    if (lead === 'Medicated') { addLine(s, fs, firstBand(fs), s.style === 'C' || s.style === 'P' ? 'Chicken' : 'Banana', totalG(fs) * 0.04, { prep: 'Mashed', cut: '' }); rem = `${a.name} is on a course of medicine; it goes in the first piece.`; note = 'Medicine from the vet room, in the first piece only.'; }
    if (lead === 'Hand-rearing') { a.ageM = ri(1, 4); a.wt = wtRound(s.kg * 0.08); const g = totalG(s.base) * 0.25;
      fs = s.c === 'M' ? [1, 2, 3, 4].map(b => ({ b, items: [{ n: 'Milk', g: g * 0.6, prep: 'Boiled', cut: '', days: WK.all, x: {} }] })) : [1, 3, 4].map(b => ({ b, items: [{ n: 'Egg & Rice Mash', g: g * 0.5, prep: 'Mixed', cut: '', days: WK.all, x: {} }] }));
      addLine(s, fs, 2, s.c === 'M' ? 'Ragi Porridge' : 'Insect Mix', g * 0.4); rem = `${a.name} was rejected by the mother; hand-reared by the keepers.`; note = 'Warm the milk to body heat. Clean the bottles after each feed.'; }
    if (lead === 'Soft Food') { soften(fs); rem = `${a.name} has worn teeth; everything soft.`; note = 'Mash fully.'; }
    const win = dated ? tbWindow(lead === 'Hand-rearing' ? 'active' : R() < 0.8 ? 'active' : 'over') : null;
    add(s, name, 'animal', a.id, dated ? { from: win[0], to: win[1] } : {}, fs, meta({ made: madeFor(win, -ri(3, 120)), reason, remarks: rem, note, site: lead === 'Senior' ? `Feed ${a.name} apart from the others.` : '' }), 'animal');
  });

  /* ---------- who certified, the kitchen, edits, updates waiting, deactivated ---------- */
  const own = rows.filter(r => r.tag !== 'slot');
  own.forEach(r => {
    const m = r.row[7]; if (m.made > -1) m.made = -1;
    if (r.tag === 'base' && r.s.plans.length === 1 && R() < 0.3) m.made = -ri(2, 6);   /* a few diets made this week */
    else if (r.tag !== 'base' && R() < 0.1) m.made = Math.max(m.made, -ri(1, 6));
    const k = r.row[5]; if (k.from && !k.rec && k.from < t) m.made = Math.min(m.made, Math.round((new Date(k.from + 'T12:00') - new Date(t + 'T12:00')) / 864e5) - 1);
    if (R() < 0.68) { const c = Math.min(0, m.made + ri(1, Math.max(1, Math.min(14, -m.made)))); m.cert = [R() < 0.55 ? 'u-aparna' : 'u-amruth', c]; if (R() < 0.62) m.kcert = ['u-suresh', Math.min(0, c + ri(0, 3))]; }
    else if (R() < 0.12) m.kcert = ['u-suresh', Math.min(0, m.made + ri(1, 5))];
  });
  /* edits: the line was different before (some this week, so Recent Changes has them) */
  const EDIT_R = ['Weight Management', 'Seasonal Change', 'Health', 'Behavioral', 'Enrichment', 'Trial'];
  const editable = shuffle(own.filter(r => r.row[7].made <= -12 && r.row[6]));
  const bump = (q, u) => u === 'pcs' ? q + 1 : u === 'kg' || u === 'ltr' ? q + (q >= 5 ? 0.5 : 0.25) : q >= 100 ? q + 20 : q >= 20 ? q + 5 : q + 1;
  const edited = [];
  editable.slice(0, 28).forEach((r, i) => {
    const m = r.row[7], recent = i < 13, n = recent ? -ri(0, 6) : -ri(7, Math.min(90, -m.made - 2));
    const fd = r.row[6].find(x => x[1].length >= 1), ln = fd[1][Math.floor(R() * fd[1].length)];
    const by = m.cert ? (R() < 0.7 ? m.cert[0] : 'u-deepa') : pick(['u-aparna', 'u-narendra', 'u-amruth']);
    const ch = R() < 0.25 && fd[1].length >= 2 ? [['add', fd[0], ln[0], null, ln[1], ln[2]]] : [['change', fd[0], ln[0], R() < 0.5 ? bump(ln[1], ln[2]) : Math.max(ln[2] === 'pcs' ? 1 : 0.25, ln[1] - (bump(ln[1], ln[2]) - ln[1])), ln[1], ln[2]]];
    if (ch[0][0] === 'change' && ch[0][3] === ch[0][4]) ch[0][3] = bump(ln[1], ln[2]);
    m.edits = [[n, by, pick(EDIT_R), ch]];
    edited.push({ r, n });
  });
  /* updates waiting for verification: the most recent edits */
  const waiting = edited.filter(x => x.n >= -6).slice(0, 10).map(x => x.r.row[0]);
  /* deactivated: some extras that ended early */
  const OFF = [['Trial', 'The trial ended; back to the species diet.'], ['Health', 'Recovered; back on the base diet.'], ['Transition', 'Moved to the new enclosure.'], ['Other', 'Replaced by a newer diet.']];
  shuffle(own.filter(r => !['base', 'slot'].includes(r.tag) && !waiting.includes(r.row[0]) && !r.row[7].edits)).slice(0, 8).forEach((r, i) => {
    const m = r.row[7], [reason, rem] = OFF[i % OFF.length]; m.off = [Math.min(0, m.made + ri(2, Math.max(2, -m.made))), pick(['u-aparna', 'u-amruth', 'u-narendra']), reason, rem];
  });

  /* ---------- build them with SEED's own builder ---------- */
  const made = rows.map(r => mkPlan(r.row));
  made.filter(p => p.shareOf).forEach(p => ev({ type: 'shared', plan: p.shareOf, at: p.created, by: p.createdBy, sp: p.sp, scope: p.scope, slot: p.id }));
  made.filter(p => waiting.includes(p.id)).forEach(p => { p.verified = false; p.review = true; });
  D0.plans.push(...made);
  D0.seq = Math.max(D0.seq, pid);

  /* ---------- requests over the new species, one or more in every state ---------- */
  const liveAt = (s, scope, ref) => made.find(p => p.sp === s.id && p.scope === scope && (scope === 'species' ? isBaseRow(p) : p.ref === ref) && p.active && !(p.to && !p.rec && p.to < t) && !p.shareOf);
  const isBaseRow = p => !p.sex && !p.from && !p.to && !p.target;
  const raised = (by, n, hm) => ({ kind: 'raised', by, at: at(n, hm) }), ok1 = (n, hm, note = '') => ({ kind: 'approved', by: 'u-aparna', at: at(n, hm), note }), ok2 = (n, hm) => ({ kind: 'approved2', by: 'u-nisha', at: at(n, hm) }), ack = (n, hm) => ({ kind: 'acked', by: 'u-suresh', at: at(n, hm) });
  const chain = (state, by, n0, extra = {}) => {
    const e = [raised(by, n0, '09:' + String(ri(10, 55)))], n1 = Math.min(0, n0 + (R() < 0.5 ? 0 : 1));
    if (state === 'pending') return e;
    if (state === 'rejected' && extra.rejBy === 'u-aparna') return [...e, { kind: 'rejected', by: 'u-aparna', at: at(n1, '15:20'), note: extra.note }];
    if (state === 'cancelled') return [...e, { kind: 'cancelled', by, at: at(n1, '11:45'), note: extra.note }];
    e.push(ok1(n1, '14:' + String(ri(10, 55)), extra.ok1 || ''));
    if (state === 'pending_hn') return e;
    if (state === 'rejected') return [...e, { kind: 'rejected', by: 'u-nisha', at: at(Math.min(0, n1 + 1), '10:30'), note: extra.note }];
    const n2 = Math.min(0, n1 + 1); e.push(ok2(n2, '09:40'));
    if (state === 'approved') return e;
    const n3 = Math.min(0, n2 + (R() < 0.5 ? 0 : 1)); e.push(ack(n3, '11:05'));
    if (state === 'acked') return e;
    e.push({ kind: 'scheduled', by: 'u-suresh', at: at(n3, '11:12'), date: extra.date, ...(extra.sNote ? { note: extra.sNote } : {}) });
    if (state === 'scheduled') return e;
    e.push({ kind: 'updated', by: 'u-suresh', at: at(Math.round((new Date(extra.date + 'T12:00') - new Date(t + 'T12:00')) / 864e5), '07:20') });
    return e;
  };
  /* [type, stopBy, how, scope, prio, reason, state, raised (days ago), by, text, extra] — how: line (a food in the diet) · band · diet · swap · other;
     extra.only: the classes the story fits (M mammals, B birds, R reptiles) */
  const REQS = [
    ['inc', '', 'line', 'species', 'normal', 'Seasonal Change', 'pending', -1, 'u-kiran', 'Cold nights now. A little more {item} in the {band} feed through the winter.'],
    ['dec', '', 'line', 'enclosure', 'normal', 'Weight Management', 'pending_hn', -2, 'u-ravi', 'The animals in {place} are heavier than at the last weigh-in. Less {item} until the next one.', { ok1: 'Fine. Weigh them again in three weeks.' }],
    ['change', '', 'swap', 'species', 'normal', 'Enrichment', 'approved', -3, 'u-kiran', 'They leave most of the {item}. Try {to} instead for a month.'],
    ['change', '', 'other', 'species', 'normal', 'Seasonal Change', 'acked', -4, 'u-kiran', 'The season has turned. Move the group onto the {diet}.'],
    ['stop', 'diet', 'diet', 'enclosure', 'normal', 'Medical', 'scheduled', -3, 'u-ravi', 'Fast day before the health checks in {place}. No food that day; water as usual.', { date: d(2), sNote: 'The vet team comes on the day after tomorrow.' }],
    ['stop', 'feed', 'band', 'site', 'normal', 'Transition', 'updated', -9, 'u-ravi', 'The group moves to the new night house. No {band} feed while they settle in.', { date: d(-5), only: 'M' }],
    ['stop', 'items', 'line', 'species', 'normal', 'Health', 'rejected', -5, 'u-kiran', 'Loose droppings since the new batch of {item}. No {item} for a week while we watch them.', { rejBy: 'u-aparna', note: 'The droppings are from the heat, not the food. Keep the diet; more shade and water.' }],
    ['inc', '', 'line', 'animal', 'normal', 'Underweight animal', 'cancelled', -6, 'u-kiran', '{animal} has lost weight since the move. More {item} for three weeks.', { note: 'The vet says the weight is back. Not needed now.', only: 'MB' }],
    ['dec', '', 'line', 'species', 'high', 'Obesity management', 'pending', 0, 'u-kiran', 'Most of the group is over its target weight. Less {item} until we weigh them again.'],
    ['change', '', 'swap', 'enclosure', 'normal', 'Health', 'pending', -1, 'u-ravi', 'The {item} delivery has been poor all week. {to} instead in {place} until the supplier changes.'],
    ['stop', 'diet', 'diet', 'animal', 'emergency', 'Medical', 'pending', 0, 'u-kiran', '{animal} goes under anaesthesia this morning for an X-ray. No food today.', { only: 'MBR' }],
    ['inc', '', 'line', 'site', 'normal', 'Breeding', 'approved', -2, 'u-ravi', 'The pairs at {place} are nesting. A little more {item} through the season.', { only: 'B' }],
    ['change', '', 'other', 'species', 'normal', 'Breeding', 'pending_hn', -1, 'u-kiran', 'Breeding has started early this year. The {diet} from now, please.', { ok1: 'Agreed; the females are in condition.' }],
    ['dec', '', 'line', 'animal', 'normal', 'Weight Management', 'scheduled', -4, 'u-kiran', '{animal} is too heavy for the climbing frame. Less {item} for a month.', { date: d(1), only: 'M' }],
    ['stop', 'items', 'line', 'enclosure', 'normal', 'Health', 'updated', -12, 'u-ravi', 'Two animals in {place} react to the {item}. Stop it there.', { date: d(-8) }],
    ['change', '', 'swap', 'animal', 'high', 'Post-op recovery', 'acked', -2, 'u-kiran', '{animal} had a tooth out. Soft {to} instead of {item} for two weeks.', { only: 'M' }],
    ['inc', '', 'line', 'enclosure', 'normal', 'Lactation', 'updated', -18, 'u-kiran', 'A mother is nursing in {place}. More {item} until the young are weaned.', { date: d(-14), only: 'M' }],
    ['stop', 'feed', 'band', 'species', 'normal', 'Behavioral', 'rejected', -7, 'u-kiran', 'They ignore the {band} feed. Stop it and give more in the other feeds.', { note: 'The midday feed keeps them busy in the heat. Keep it; make it smaller instead.' }],
    ['change', '', 'swap', 'site', 'normal', 'Other', 'cancelled', -8, 'u-ravi', 'The market has no {item} this month. {to} instead at {place}.', { note: 'The supplier found some. Not needed.' }],
    ['dec', '', 'line', 'site', 'high', 'Seasonal Change', 'pending', -1, 'u-ravi', 'They move less in the cool weather at {place} and leave food. Less {item} until spring.'],
  ];
  const usedSp = new Set(), reqs = [];
  const linesOf = p => p.feeds.flatMap(f => f.items.map(l => ({ band: f.band, l })));
  const grams = l => l.qty * (l.unit === 'kg' || l.unit === 'ltr' ? 1000 : l.unit === 'pcs' ? 50 : 1);
  const PROTEIN = ['Chicken', 'Mutton', 'Fish', 'Egg', 'Mealworm', 'Insect Mix', 'Chicken Stew', 'Egg & Rice Mash'], GRAIN = ['Maize', 'Rice', 'Ragi', 'Sunflower Seeds', 'Seed Mix', 'Ragi Porridge'];
  const SWAP_ANY = [['Guava', 0.5], ['Papaya', 0.5], ['Sweet Potato', 0.5], ['Carrot', 0.5], ['Ragi', 0.5], ['Seed Mix', 0.5], ['Fish', 0.3], ['Chicken', 0.3]];
  REQS.forEach(([type, stopBy, how, scope, prio, reason, state, n0, by, text, extra = {}], i) => {
    const cands = shuffle(withDiet.filter(s => !usedSp.has(s.id) && !s.slot && (!extra.only || extra.only.includes(s.c))));
    for (const s of cands) {
      let ref = null, p = null;
      if (scope === 'species') p = liveAt(s, 'species');
      else if (scope === 'site') { ref = reason === 'Breeding' && sitesOf(s).includes(47) ? 47 : secSite[s.sec]; p = liveAt(s, 'site', ref) || liveAt(s, 'species'); }   /* its main site; the Breeding Centre for a breeding request */
      else if (scope === 'enclosure') { const e = s.main[s.main.length - 1]; ref = e.id; p = liveAt(s, 'enclosure', ref) || liveAt(s, 'species'); }
      else { const a = s.animals.find(x => x.name && s.main.some(e => e.id === x.enc)) || s.animals.find(x => s.main.some(e => e.id === x.enc)); named(s, a); ref = a.id; p = liveAt(s, 'animal', ref) || liveAt(s, 'species'); }
      if (!p || !p.feeds.length) continue;
      if (how === 'band' && p.feeds.length < 2) continue;
      if (reason === 'Lactation' && !s.animals.some(a => a.sex === 'f')) continue;
      const other = how === 'other' ? made.find(q => q.sp === s.id && q.scope === 'species' && q.id !== p.id && q.active && !q.target && !q.sex && q.rec && (reason === 'Breeding') === (q.reason === 'Breeding')) : null;
      if (how === 'other' && !other) continue;
      const lines = linesOf(p).filter(x => x.l.unit !== 'pcs');
      if ((how === 'line' || how === 'swap') && !lines.length) continue;
      /* Stop Food takes out a side food, never the main one */
      if (type === 'stop' && how === 'line' && new Set(lines.map(x => x.l.item)).size < 3) continue;
      const L = type === 'stop' && how === 'line' ? [...lines].sort((a, b) => grams(a.l) - grams(b.l))[0] : pick(lines.length ? lines : linesOf(p)), it = L ? itemOf(L.l.item) : null;
      /* a swap stays in the food's group: a protein for a protein, a grain for a grain, produce for produce */
      const grp = n => PROTEIN.includes(n) ? 'p' : GRAIN.includes(n) ? 'g' : 'v', inPlan = linesOf(p).map(x => itemOf(x.l.item).name);
      const swapTo = how === 'swap' ? wpick([...poolOf(s), ...SWAP_ANY].filter(([n]) => n !== 'Egg' && it && grp(n) === grp(it.name)), inPlan) : null;
      if (how === 'swap' && !swapTo) continue;
      const bandHow = how === 'band' ? p.feeds[p.feeds.length - 1].band : null;
      const place = scope === 'species' ? s.name : scope === 'site' ? D0.sites.find(x => x.id === ref).name : scope === 'enclosure' ? s.encs.find(e => e.id === ref).name : s.animals.find(a => a.id === ref).name;
      let changes = [], diet = null, title;
      const nm = n => n.toLowerCase(), cap = n => n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
      if (type === 'inc' || type === 'dec') { const q = L.l.unit === 'kg' || L.l.unit === 'ltr' ? Math.max(0.25, Math.round(L.l.qty * (type === 'inc' ? 1.2 : 0.75) * 4) / 4) : Math.max(1, round(L.l.qty * (type === 'inc' ? 1.2 : 0.75), L.l.qty >= 50 ? 5 : 1));
        changes = [{ op: 'change', band: L.band, item: L.l.item, qty: q === L.l.qty ? q + (type === 'inc' ? 1 : -1) * (L.l.unit === 'kg' ? 0.25 : 1) : q, unit: L.l.unit }]; title = `${type === 'inc' ? 'More' : 'Less'} ${nm(it.name)} · ${place}`; }
      else if (type === 'stop' && stopBy === 'diet') title = `${scope === 'animal' && prio === 'emergency' ? 'Stop all food today' : 'Stop all food for a day'} · ${place}`;
      else if (type === 'stop' && stopBy === 'feed') { changes = [{ op: 'stopband', band: bandHow }]; title = `Stop the ${TIME_BANDS.find(b => b.id === bandHow).start} feed · ${place}`; }
      else if (type === 'stop') { changes = [{ op: 'remove', band: L.band, item: L.l.item }]; title = `Stop ${nm(it.name)} · ${place}`; }
      else if (how === 'other') { diet = other.id; title = `${other.name} · ${s.name}`; }
      else { changes = [{ op: 'change', band: L.band, item: L.l.item, to: ITEM_ID[swapTo], qty: L.l.qty, unit: L.l.unit }]; title = `${cap(swapTo)} instead of ${nm(it.name)} · ${place}`; }
      const bandStart = TIME_BANDS.find(b => b.id === (bandHow || (L && L.band) || 2)).start;
      const body = text.replace(/\{item\}/g, it ? nm(it.name) : 'food').replace(/\{to\}/g, swapTo ? nm(swapTo) : '').replace(/\{place\}/g, place).replace(/\{animal\}/g, place).replace(/\{diet\}/g, other ? other.name : '').replace(/\{band\}/g, bandStart)
        .replace(/^([a-z])/, c => c.toUpperCase()).replace(/\. ([a-z])/g, (m0, c) => '. ' + c.toUpperCase());
      const events = chain(state, by, n0, extra);
      reqs.push({ id: `REQ38-${String(524 + i).padStart(5, '0')}`, type, stopBy, sp: s.id, plan: p.id, scope, ref, by, prio, reason, title, text: body, changes, diet,
        files: i % 6 === 2 ? [SAMPLE_FILES_MORE[i % 3]] : [], start: (events.find(e => e.kind === 'scheduled') || {}).date || null, state, events });
      usedSp.add(s.id);
      break;
    }
  });
  D0.requests.push(...reqs);
  D0.rseq = 523 + reqs.length;

  /* ---------- old diet PDFs for some of the new species ---------- */
  [['Tiger', 'Tiger diet – old zoo 2023.pdf', -540, 'Before the move to Big Cat Ridge.'], ['Elephant', 'Elephant camp ration chart.pdf', -800, 'Scanned from the mahout register.'],
    ['Gorilla', 'Gorilla troop diet 2024.pdf', -400, ''], ['Penguin', 'Penguin fish schedule.pdf', -300, 'From the importing zoo.'],
    ['Mugger', 'Crocodile feeding log 2022.pdf', -1000, ''], ['Peafowl', 'Pheasantry feed chart.pdf', -260, 'Typed up from the old notice board.']].forEach(([sh, name, n, note]) => {
    const s = byShort[sh]; if (!s) return;
    D0.oldPdfs.push({ id: D0.oldPdfs.length + 1, sp: s.id, name, at: at(n, '11:00'), by: 'u-narendra', diet: pick(['u-aparna', 'u-amruth']), note });
  });
}
/* attachments on a few of the new requests (the request form's sample files) */
const SAMPLE_FILES_MORE = [{ name: 'Vet note.pdf', kind: 'pdf', size: '320 KB' }, { name: 'Photo of the enclosure.jpg', kind: 'image', size: '1.4 MB' }, { name: 'Weight chart.xlsx', kind: 'doc', size: '42 KB' }];
