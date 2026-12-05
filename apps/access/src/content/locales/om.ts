// DRAFT Afaan Oromoo. Not reviewed by native speakers, GBV practitioners, clinicians or lawyers.
import { build } from './build'

export const omContent = build({
  reviewNotice: 'Barruu yaalii. Ogeessi miidhaa saalaa, ogeessi fayyaa fi ogeessi seeraa ammallee hin sakatta’in; kanaaf akka gorsa ogummaatti hin fudhatin. Jijjiiramuu danda’a.',
  happening: {
    heading: 'Maaltu ta’aa jira?',
    intro: 'Ibsa wanta si mudateef dhiyoo ta’e filadhu. Jecha sirrii beekuun hin barbaachisu; tokkoo ol banuu dandeessa. KELELA deebii kee hin madaalu, si hin ramadu, kan dubbiste hin yaadatu.',
    noRecord: 'KELELA garee ati bante hin galmeessu.',
    findLabel: 'Tajaajila barbaadi:',
    guideLink: 'Waa’ee kanaa qajeelfama gaafadhu',
    onlineLink: 'Waa’ee tuffii toora interneetii dabalataan dubbisi',
    under18: {
      heading: 'Yoo umuriin kee 18 gadi ta’e',
      body: 'Gargaarsa gaafachuu fi gaaffii gaafachuuf eeyyamameera. KELELA umurii kee hin gaafatu. Giddugala Tokkoo hospitaalaa ykn tajaajilli eegumsa daa’immanii maal akka itti aanu ibsuu danda’a. Gosa yaalii kana keessatti KELELA tajaajila kana agarsiisuu danda’a; garuu fedhii kee bakka bu’ee ergu hin danda’u.',
      reporting: 'Ogeessonni tokko tokko yeroo daa’imni balaa keessa jirtu gabaasuuf itti gaafatamummaa qabaachuu danda’u. Sakatta’iinsa seeraa waan barbaachisuuf KELELA seera kana ammaaf hin ibsu.',
      find: 'Daa’imman fi dargaggootaaf gargaarsa barbaadi',
    },
    groups: [
      ['Namni tokko qaama koo miidhaa jira', ['Rukutuu, mukaa’uu, dhiibuu ykn gubuu', 'Meeshaan miidhamuu', 'Qabamuu ykn cufamuu'], 'Namni miidhaa kana geessise eenyu akka ta’e nama kamiifuu osoo hin himin miidhaaf yaala argachuu dandeessa. Gara poolisii deemuun filannoo tokko; garuu odeeffannoo as dubbisuuf gonkumaa dirqama miti.'],
      ['Namni tokko dirqisiisee ykn dhiibee saalfachuu ykn tuqaa na gochise', ['Saalfachuu ykn tuquu kan hin fedhin', 'Saalfachuuf dhiibamuu ykn sodaachisamuu', 'Hiriyyaan ykn miseensi maatii dirqisiisee saalfachuu'], 'Wanti ta’e dogoggora kee miti. Yaalii fayyaa keetiif barbaachisaa dha; dafee ta’e caalaa gaarii dha. Booda deemuunis gaarii dha. Bakka Giddugalli Tokkoo jirutti yaalii, poolisii fi gorsa seeraa waliin kennuu danda’a; garuu naannoon hundi hin qabu. Maal akka gootu kan murteessu ati.'],
      ['Hiriyyaan ykn miseensi maatii na too’ata ykn na sodaachisa', ['Yeroo hundaa ilaalamuu, hordofamuu ykn sakatta’amuu', 'Sodaachisamuu, arrabsamuu ykn salphifamuu', 'Hiriyyoota, maatii, hojii ykn barnoota irraa dhoorkamuu'], 'Namni tokko osoo hin rukutin illee too’achuu fi sodaachisuun gosa ukkaamsaati. Saffisa kee mataa keetiin dubbisuu, nama haasofsiisuu ykn tajaajila ilaaluu dandeessa.'],
      ['Namni tokko maallaqa ykn qabeenya koo too’ata', ['Mindaa ykn qusannoo kee fudhachuu', 'Hojjechuu ykn qabeenya qabaachuu irraa dhoorkuu', 'Lafa, mana ykn meeshaa fudhachuu'], 'Tajaajilli gorsa seeraa filannoo kee ibsuu danda’a. Gorsa gaafachuun dhimma jalqabuu jechuu miti.'],
      ['Durboon tokko heeruma dirqamaa ykn faccisuutti dhiibamaa jirti', ['Durboon tokko heerumtti dirqamaa jirti', 'Durboon tokko faccisuuf (faccisa qaama saalaa durbaa) qophaa’aa jirti'], 'Yoo kun ati ykn durba beektu irratti ta’e, tajaajilli eegumsa daa’immanii ykn Giddugalli Tokkoo hospitaalaa gargaarsi maal akka jiru ibsuu danda’a. Maqaa osoo hin kennin gaafachuu dandeessa.'],
      ['Toora interneetii irratti ykn bilbila koo irratti wanti tokko ta’aa jira', ['Suuraa dhuunfaa qoodnaan sodaachisuu', 'Herregoota sobaa maqaa ykn suuraa kee fayyadaman', 'Bilbila ykn herrega keetiin hordofamuu'], 'KELELA fuula kanaaf qaba. Suuraa, haasaa ykn jecha iccitii kee gonkumaa hin gaafatu.'],
      ['Namni tokko fedhii koo ala akka hojjedhu ykn imalu na godhaa jira', ['Waa’ee hojii bakka biraa ykn biyya biraa irratti gowwoomsamuu', 'Waraqaan kee fudhatamuu', 'Mindaa ykn filannoo malee hojjechiifamuu'], 'Tajaajilli namoota dhiphisamanii jiran gargaaru jira. Nama kamiifuu osoo hin himin ilaaluu dandeessa.'],
      ['Maaltu akka ta’aa jiru mirkaneeffachuu hin danda’u', ['Wanti tokko sirrii hin fakkaatu garuu jecha hin qabdu', 'Waa’ee nama biraa yaaddofteetta'], 'Jecha sirrii beekuun si hin barbaachisu. Saffisa kee mataa keetiin dubbisuu, qajeelfama gaafachuu ykn tajaajila ilaaluu dandeessa. Yoo waa’ee nama biraa yaaddofte, dhaggeeffachuun dhiibbaa malee ni gargaara.'],
    ],
  },
  onlineAbuse: {
    heading: 'Tuffii toora interneetii fi sodaachisuu',
    intro: 'Wanta ta’aa jiru filadhu. Wanti ati filattu homtuu hin kuufamu.',
    legend: 'Maaltu ta’aa jira?',
    neverAsk: 'KELELA suuraa, haasaa ykn jecha iccitii kee gonkumaa hin gaafatu. Maaloo saayitii kana irratti hin barreessin, hin fe’inis.',
    legal: 'Karaan seeraa tuffii toora interneetii Itiyoophiyaatti ifa nuuf miti. KELELA gorsa seeraa hin kennu. Abbaan seeraa ykn tajaajilli gargaarsa seeraa filannoo kee ibsuu danda’a.',
    noSpecialist: 'Gosa yaalii kanaaf ogeessi tuffii toora interneetii Itiyoophiyaa mirkanaa’e hin jiru. Galmeen tuffii toora interneetii tarreeffama keessa jiru fakkeenya qofa.',
    findLabel: 'Gargaarsa tuffii toora interneetii barbaadi',
    topics: [
      ['Namni tokko suuraa ykn ergaa koo dhuunfaa qoodna jedhee na sodaachisaa jira', ['Hin kaffalin; suuraa, ergaa ykn maallaqa dabalataa hin ergin. Kaffaluun yeroo baay’ee gaaffii dabalataa fida.', 'Yoo nageenya qabaate sodaachisa sana qabadhu: meeshaa namichi hin argine irratti iskiriinshoot fudhadhu.', 'Osoo hin cufin yaadi. Cufuun nama sana akeekkachiisuu danda’a; kanaaf yeroo nageenya qabu filadhu.', 'Herrega sana feestiviitiif (waltajjiif) gabaasi. Waltajjiin baay’een sodaachisaa fi suuraa dhuunfaa gabaasuuf karaa qabu.', 'Nama amanattu ykn tajaajila tuffii toora interneetii gargaaru haasofsiisi.']],
      ['Suuraan ykn ergaan koo dhuunfaa qoodameera', ['Suuraa dhuunfaa eeyyama malee qooduun miidhaa sirraan ga’e dha. Dogoggora kee miti.', 'Yoo nageenya qabaate galmee qabadhu: iskiriinshootii fi teessoo fuula ykn herrega sanaa.', 'Qabiyyee sana waltajjiitti gabaasii akka balleeffamu gaafadhu.', 'Nama amanattu ykn tajaajila si deeggaru haasofsiisi.']],
      ['Namni tokko toora interneetii irratti na hordofaa ykn na hordofsiisaa jira', ['Akaakuu hubadhu; fakkeenyaaf namni tokko bakka turte ykn wanta barreessite beekuu. Kunniin mallattoo malee ragaa miti.', 'Yoo nageenya qabaate, bakka namichi hin ga’in wanta ta’e fi yeroo ta’e galmee dhuunfaa qabadhu.', 'Meeshaa namichi hin argine irraa jecha iccitii jijjiiri. Sirreeffamni nama hordofu akeekkachiisuu danda’a; yeroo fi nageenya kee yaadi.', 'Nama amanattu ykn tajaajila tuffii toora interneetii gargaaru haasofsiisi.']],
      ['Namni tokko ana fakkaachuun dhiyaachaa jira', ['Yoo nageenya qabaate herrega sobaa sanaa iskiriinshoot fudhadhu.', 'Herrega sana akka ana fakkaatu waltajjiitti gabaasi.', 'Yoo nageenya qabaate, herregni sun kan kee akka hin taane jechoota mataa keetiin namoota beektuuf himi.', 'Nama amanattu ykn tajaajila tuffii toora interneetii gargaaru haasofsiisi.']],
      ['Namni tokko bilbila koo ykn herrega koo ilaalaa jira jedhee yaada', ['Mallattoon appii hin beekamne, baatirii dafee dhumuu, ykn namni tokko wanta hin beekne beekuu ta’uu danda’a. Kunniin mallattoo malee ragaa miti.', 'Gargaarsa barbaaduuf meeshaa biraa, kan namichi hin ga’in fayyadami.', 'Appii hordofuu balleessuun nama sana akeekkachiisuu danda’a. Teekniishiyaan amanamaa ykn tajaajilli deeggarsaa meeshicha karaa nageenya qabuun sakatta’uu danda’a.', 'Yeroo jijjiirama gochuun nagaa taʼu qofa “Herrega koo eegi” gadii fayyadami.']],
    ],
  },
  rights: {
    heading: 'Mirga kee beeki',
    body: 'Kaardiin seeraa afaan salphaa ammaaf hin maxxanfamne. Dursa abbaan seeraa ogummaa qabu sakatta’uu qaba; KELELA odeeffannoo seeraa nama kamuu hin sakatta’in hin agarsiisu. Kun karoorfameera malee amma hin argamu.',
    meanwhile: 'Yeroo ammaa tajaajilli gargaarsa seeraa filannoo kee ibsuu danda’a. Gorsa gaafachuun dhimma jalqabuu jechuu miti.',
    find: 'Tajaajila gorsa seeraa barbaadi',
  },
})
