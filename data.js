// Every number here is copied from the project's own result files (Weeks 3 to 6).
const CUT = 0.6291; // Week 4 cut-off used by the app

// Demo upload from Week 6: XC122770.ogg, eight pieces of 3 seconds.
const DEMO = [
 [0,'niwpig1','Nilgiri Wood-Pigeon',.770],[3,'niwpig1','Nilgiri Wood-Pigeon',.796],[6,'niwpig1','Nilgiri Wood-Pigeon',.775],
 [9,'niwpig1','Nilgiri Wood-Pigeon',.730],[12,'niwpig1','Nilgiri Wood-Pigeon',.741],[15,'nilfly2','Nilgiri Flycatcher',.732],
 [18,'niwpig1','Nilgiri Wood-Pigeon',.763],[21,'niwpig1','Nilgiri Wood-Pigeon',.758]
].map(r => ({start:r[0],code:r[1],closest:r[1],name:r[2],sim:r[3],unknown:false,file:'XC122770.ogg',site:'test',lat:11.08,lon:76.45,when:'2026-12-23 07:01:48',demo:true}));

// The 18 endemic birds: code, English, Tamil ('' = not found yet), scientific
const BIRDS = [
 ['niwpig1','Nilgiri Wood-Pigeon','நீலகிரி காட்டுப்புறா','Columba elphinstonii'],
 ['kerlau2','Palani Laughingthrush','','Montecincla fairbanki'],
 ['whbsho3','White-bellied Sholakili','குட்டை இறக்கையன்','Sholicola albiventris'],
 ['nilfly2','Nilgiri Flycatcher','நீலகிரி ஈப்பிடிப்பான்','Eumyias albicaudatus'],
 ['wynlau1','Wayanad Laughingthrush','வயநாட்டுச் சிரிப்பான்','Pterorhinus delesserti'],
 ['barfly1','Black-and-orange Flycatcher','','Ficedula nigrorufa'],
 ['wbbfly1','White-bellied Blue Flycatcher','வெள்ளை வயிற்று நீல ஈப்பிடிப்பான்','Cyornis pallidipes'],
 ['mawthr1','Malabar Whistling-Thrush','சீகார்ப் பூங்குருவி','Myophonus horsfieldii'],
 ['maghor2','Malabar Gray Hornbill','மலபார் சாம்பல் இருவாச்சி','Ocyceros griseus'],
 ['malpar1','Malabar Parakeet','','Psittacula columboides'],
 ['crfbar1','Malabar Barbet','','Psilopogon malabaricus'],
 ['malwoo1','Malabar Woodshrike','','Tephrodornis sylvicola'],
 ['crbsun2','Crimson-backed Sunbird','','Leptocoma minima'],
 ['bkcbul1','Flame-throated Bulbul','','Rubigula gularis'],
 ['whbtre1','White-bellied Treepie','வெள்ளை வயிற்று வால் காக்கை','Dendrocitta leucogastra'],
 ['rufbab3','Rufous Babbler','கருஞ்சிவப்புச் சிலம்பன்','Argya subrufa'],
 ['pomgrp2','Gray-fronted Green-Pigeon','சாம்பல் நெற்றிப் புறா','Treron affinis'],
 ['plaflo1','Nilgiri Flowerpecker','','Dicaeum concolor']
].map(b => ({code:b[0],name:b[1],ta:b[2],sci:b[3],endemic:true}));

// The other 86 birds that also have an ID card: code, English, scientific. Names come from the forest test set's own species list.
const OTHERS = [
 ['ashdro1','Ashy Drongo','Dicrurus leucophaeus'],
 ['asbfly','Asian Brown Flycatcher','Muscicapa dauurica'],
 ['emedov2','Asian Emerald Dove','Chalcophaps indica'],
 ['asikoe2','Asian Koel','Eudynamys scolopaceus'],
 ['bwfshr1','Bar-winged Flycatcher-shrike','Hemipus picatus'],
 ['blaeag1','Black Eagle','Ictinaetus malaiensis'],
 ['blnmon1','Black-naped Monarch','Hypothymis azurea'],
 ['bkrfla1','Black-rumped Flameback','Dinopium benghalense'],
 ['brodro1','Bronzed Drongo','Dicrurus aeneus'],
 ['brnhao1','Brown Boobook','Ninox scutulata'],
 ['brfowl1','Brown Fish-Owl','Ketupa zeylonensis'],
 ['brwowl1','Brown Wood-Owl','Strix leptogrammica'],
 ['bncwoo3','Brown-capped Pygmy Woodpecker','Yungipicus nanus'],
 ['brcful1','Brown-cheeked Fulvetta','Alcippe poioicephala'],
 ['chbeat1','Chestnut-headed Bee-eater','Merops leschenaulti'],
 ['comfla1','Common Flameback','Dinopium javanense'],
 ['cohcuc1','Common Hawk-Cuckoo','Hierococcyx varius'],
 ['comior1','Common Iora','Aegithina tiphia'],
 ['comros','Common Rosefinch','Carpodacus erythrinus'],
 ['comtai1','Common Tailorbird','Orthotomus sutorius'],
 ['cregos1','Crested Goshawk','Accipiter trivirgatus'],
 ['crseag1','Crested Serpent-Eagle','Spilornis cheela'],
 ['dafbab1','Dark-fronted Babbler','Dumetia atriceps'],
 ['hoopoe','Eurasian Hoopoe','Upupa epops'],
 ['forwag1','Forest Wagtail','Dendronanthus indicus'],
 ['goflea1','Golden-fronted Leafbird','Chloropsis aurifrons'],
 ['grejun2','Gray Junglefowl','Gallus sonneratii'],
 ['grywag','Gray Wagtail','Motacilla cinerea'],
 ['placuc3','Gray-bellied Cuckoo','Cacomantis passerinus'],
 ['gybpri1','Gray-breasted Prinia','Prinia hodgsonii'],
 ['grenig1','Great Eared-Nightjar','Lyncornis macrotis'],
 ['grehor1','Great Hornbill','Buceros bicornis'],
 ['grecou1','Greater Coucal','Centropus sinensis'],
 ['grefla1','Greater Flameback','Chrysocolaptes guttacristatus'],
 ['grtdro1','Greater Racket-tailed Drongo','Dicrurus paradiseus'],
 ['grnwar1','Green Warbler','Phylloscopus nitidus'],
 ['grewar3','Greenish Warbler','Phylloscopus trochiloides'],
 ['heswoo1','Heart-spotted Woodpecker','Hemicircus canente'],
 ['houcro1','House Crow','Corvus splendens'],
 ['eurbla2','Indian Blackbird','Turdus simillimus'],
 ['inbrob1','Indian Blue Robin','Larvivora brunnea'],
 ['ingori1','Indian Golden Oriole','Oriolus kundoo'],
 ['aspfly1','Indian Paradise-Flycatcher','Terpsiphone paradisi'],
 ['compea','Indian Peafowl','Pavo cristatus'],
 ['indpit1','Indian Pitta','Pitta brachyura'],
 ['insbab1','Indian Scimitar-Babbler','Pomatorhinus horsfieldii'],
 ['insowl1','Indian Scops-Owl','Otus bakkamoena'],
 ['indtit1','Indian Yellow Tit','Machlolophus aplonotus'],
 ['junbab2','Jungle Babbler','Argya striata'],
 ['junmyn1','Jungle Myna','Acridotheres fuscus'],
 ['grynig2','Jungle Nightjar','Caprimulgus indicus'],
 ['junowl1','Jungle Owlet','Glaucidium radiatum'],
 ['labcro1','Large-billed Crow','Corvus macrorhynchos'],
 ['lblwar1','Large-billed Leaf Warbler','Phylloscopus magnirostris'],
 ['lesyel1','Lesser Yellownape','Picus chlorolophus'],
 ['litspi1','Little Spiderhunter','Arachnothera longirostra'],
 ['maltro1','Malabar Trogon','Harpactes fasciatus'],
 ['moipig1','Mountain Imperial-Pigeon','Ducula badia'],
 ['scamin3','Orange Minivet','Pericrocotus flammeus'],
 ['pabflo1','Pale-billed Flowerpecker','Dicaeum erythrorhynchos'],
 ['piebus1','Pied Bushchat','Saxicola caprata'],
 ['plhpar1','Plum-headed Parakeet','Psittacula cyanocephala'],
 ['putbab1','Puff-throated Babbler','Pellorneum ruficeps'],
 ['pursun4','Purple Sunbird','Cinnyris asiaticus'],
 ['redspu1','Red Spurfowl','Galloperdix spadicea'],
 ['revbul','Red-vented Bulbul','Pycnonotus cafer'],
 ['rewlap1','Red-wattled Lapwing','Vanellus indicus'],
 ['rufwoo2','Rufous Woodpecker','Micropternus brachyurus'],
 ['rutfly6','Rusty-tailed Flycatcher','Ficedula ruficauda'],
 ['shikra1','Shikra','Accipiter badius'],
 ['smamin1','Small Minivet','Pericrocotus cinnamomeus'],
 ['sohmyn1','Southern Hill Myna','Gracula indica'],
 ['spepic1','Speckled Piculet','Picumnus innominatus'],
 ['sbeowl1','Spot-bellied Eagle-Owl','Bubo nipalensis'],
 ['spodov','Spotted Dove','Streptopelia chinensis'],
 ['sqtbul1','Square-tailed Bulbul','Hypsipetes ganeesa'],
 ['sttwoo1','Streak-throated Woodpecker','Picus xanthopygaeus'],
 ['thbwar1','Thick-billed Warbler','Arundinax aedon'],
 ['tibfly3','Tickell\'s Blue Flycatcher','Cyornis tickelliae'],
 ['tilwar1','Tickell\'s Leaf Warbler','Phylloscopus affinis'],
 ['vefnut1','Velvet-fronted Nuthatch','Sitta frontalis'],
 ['vehpar1','Vernal Hanging-Parrot','Loriculus vernalis'],
 ['whbwoo2','White-bellied Woodpecker','Dryocopus javensis'],
 ['whbwat1','White-breasted Waterhen','Amaurornis phoenicurus'],
 ['whcbar1','White-cheeked Barbet','Psilopogon viridis'],
 ['whtkin2','White-throated Kingfisher','Halcyon smyrnensis']
].map(b => ({code:b[0],name:b[1],ta:'',sci:b[2],endemic:false}));
const EVERY = [...BIRDS, ...OTHERS];
// How many BirdCLEF 2024 recordings each bird has, and how many labelled calls it has in the forest test set.
const HAVE = {niwpig1:[5,2],kerlau2:[14,288],whbsho3:[22,62],nilfly2:[8,4],wynlau1:[6,89],barfly1:[20,758],wbbfly1:[7,221],mawthr1:[46,1396],maghor2:[30,310],malpar1:[20,23],crfbar1:[13,1910],malwoo1:[10,5],crbsun2:[24,1070],bkcbul1:[24,4],whbtre1:[21,129],rufbab3:[17,16],pomgrp2:[9,9],plaflo1:[20,977],ashdro1:[109,114],asbfly:[105,323],emedov2:[53,206],asikoe2:[275,4],bwfshr1:[31,16],blaeag1:[6,9],blnmon1:[173,124],bkrfla1:[29,4],brodro1:[114,32],brnhao1:[122,8],brfowl1:[17,20],brwowl1:[79,4],bncwoo3:[7,2],brcful1:[86,134],chbeat1:[22,33],comfla1:[32,4],cohcuc1:[76,5],comior1:[219,2],comros:[500,27],comtai1:[302,222],cregos1:[40,7],crseag1:[153,171],dafbab1:[22,222],hoopoe:[500,22],forwag1:[44,18],goflea1:[46,23],grejun2:[51,439],grywag:[500,11],placuc3:[38,3],gybpri1:[115,41],grenig1:[41,7],grehor1:[37,350],grecou1:[163,31],grefla1:[58,127],grtdro1:[278,326],grnwar1:[142,363],grewar3:[500,748],heswoo1:[22,32],houcro1:[139,17],eurbla2:[24,59],inbrob1:[59,216],ingori1:[40,3],aspfly1:[26,22],compea:[70,69],indpit1:[61,17],insbab1:[63,605],insowl1:[36,147],indtit1:[12,15],junbab2:[79,38],junmyn1:[15,49],grynig2:[20,2],junowl1:[49,2],labcro1:[235,20],lblwar1:[90,1108],lesyel1:[22,11],litspi1:[123,5],maltro1:[17,35],moipig1:[27,201],scamin3:[12,142],pabflo1:[47,37],piebus1:[89,8],plhpar1:[28,130],putbab1:[224,336],pursun4:[125,40],redspu1:[16,17],revbul:[101,73],rewlap1:[135,14],rufwoo2:[49,4],rutfly6:[8,58],shikra1:[96,13],smamin1:[20,18],sohmyn1:[42,459],spepic1:[45,69],sbeowl1:[25,7],spodov:[155,144],sqtbul1:[24,526],sttwoo1:[20,12],thbwar1:[102,115],tibfly3:[104,7],tilwar1:[21,35],vefnut1:[41,30],vehpar1:[36,244],whbwoo2:[75,279],whbwat1:[167,129],whcbar1:[56,1743],whtkin2:[185,53]};
const ABOUT = {
 grefla1:'Newer bird lists count the Western Ghats form as its own endemic species, the Malabar Flameback. This ID card was also made from recordings outside the Western Ghats.',
 moipig1:'Newer bird lists count the Western Ghats form as its own endemic species, the Malabar Imperial-Pigeon. This ID card was also made from recordings outside the Western Ghats.',
 sqtbul1:'Almost an endemic: it lives in the Western Ghats and Sri Lanka.'
};

// Weeks 3 and 4: share of forest clips named correctly
const GROUPS = {all:['All birds','18,890 clips of 104 known birds'],common:['Common','29 birds with more than 100 recordings, 3,522 clips'],medium:['Medium','34 birds with 31 to 100 recordings, 7,830 clips'],rare:['Rare','41 birds with 30 recordings or fewer, 7,538 clips'],endemics:['Endemic','18 Western Ghats birds, 7,273 clips']};
const METHODS = [
 ['ID cards','Plain average, no training',{all:.162,common:.054,medium:.179,rare:.197,endemics:.232}],
 ['BirdNET + simple classifier','Baseline',{all:.117,common:.054,medium:.111,rare:.154,endemics:.191}],
 ['EchoGhats prototype network','Trained on small practice games',{all:.109,common:.037,medium:.105,rare:.147,endemics:.183}],
 ['EfficientNet','Learns from pictures of sound',{all:.086,common:.045,medium:.083,rare:.109,endemics:.132}]
];
// Week 5, mean of 5 repeats. base = clean ID cards with no forest examples.
const FEW = {
 all:{seg:'All birds',base:.165,forest:[.135,.130,.151],mixed:[.167,.164,.174],probe:[.153,.159,.183],title:'Forest examples helped only a little',say:'Share of forest clips named correctly, as each bird gets up to 5, 10 or 30 forest examples. The best score, 18.3%, used 30 examples and the simple classifier.'},
 common:{seg:'Common',base:.050,forest:[.215,.173,.201],mixed:[.191,.147,.166],probe:[.124,.129,.176],title:'Common birds gained the most',say:'Common birds went from 5.0% to 21.5% with only 5 forest examples each.'},
 endemics:{seg:'Endemic',base:.241,forest:[.153,.156,.176],mixed:[.198,.208,.215],probe:[.217,.213,.223],title:'Endemic birds did best with clean ID cards',say:'For the 18 endemics, no forest mix beat the clean ID cards at 24.1%. That is why the app uses clean cards.'},
 hidden:{seg:'Hidden birds',auc:1,base:.457,forest:[.668,.642,.629],mixed:[.631,.614,.608],probe:[.513,.524,.534],title:'Forest examples helped spot hidden birds',say:'This score (AUROC) tells how well the system separates known birds from 5 birds it never learned. 0.5 is a coin toss and 1.0 is perfect.'},
 only:{seg:'Forest-only birds',auc:1,base:.567,forest:[.426,.428,.442],mixed:[.470,.473,.481],probe:[.558,.545,.573],title:'But they hurt on 7 forest-only birds',say:'Same score, for 7 birds that appear only in the forest set. Forest ID cards fell below a coin toss here. We do not know why yet.'}
};
