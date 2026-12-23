// Every number here is copied from the project's own result files (Weeks 3 to 6).
const CUT = 0.6291; // Week 4 cut-off used by the app

// Demo upload from Week 6: XC122770.ogg, eight pieces of 3 seconds.
const DEMO = [
 [0,'niwpig1','Nilgiri Wood-Pigeon',.770],[3,'niwpig1','Nilgiri Wood-Pigeon',.796],[6,'niwpig1','Nilgiri Wood-Pigeon',.775],
 [9,'niwpig1','Nilgiri Wood-Pigeon',.730],[12,'niwpig1','Nilgiri Wood-Pigeon',.741],[15,'nilfly2','Nilgiri Flycatcher',.732],
 [18,'niwpig1','Nilgiri Wood-Pigeon',.763],[21,'niwpig1','Nilgiri Wood-Pigeon',.758]
].map(r => ({start:r[0],code:r[1],closest:r[1],name:r[2],sim:r[3],unknown:false,file:'XC122770.ogg',site:'test',lat:11.08,lon:76.45,when:'2026-12-23 07:01:48',demo:true}));

// code, English, Tamil ('' = not found yet), scientific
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
].map(b => ({code:b[0],name:b[1],ta:b[2],sci:b[3]}));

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
