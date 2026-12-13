/* ===== 無臉市集：資料 ===== 第三天固定副本。判斷依據是「語氣與行為」，不是長相。 */
const TONES=[['sincere','誠懇'],['polite','客氣'],['crisp','俐落'],['haggle','壓價'],['mock','嘲弄']];
const TONE_PRE={sincere:'老實說，我是真心想問：',polite:'打擾了，不好意思，請問：',crisp:'直接說重點：',haggle:'這價錢好像不太划算，所以我想問：',mock:'哼，讓我猜猜你又要吹什麼：'};
const TOPICS=[['source','問貨源'],['news','問近況'],['neighbor','問他對隔壁攤的看法'],['half','問「我先付一半行嗎」'],['face','偷偷問他長什麼樣']];
const TOPIC_Q={source:'你的貨是從哪裡來的？',news:'你最近過得怎麼樣？',neighbor:'你覺得隔壁那個攤位怎麼樣？',half:'我先付一半，行嗎？',face:'你到底長什麼樣子？'};
const LVL=['冷淡','普通','熱絡','信任'];
const lvl=m=>m<=0?0:m<=2?1:m<=4?2:3;
const MASKS=[{c:'#d8d2c2',p:'dots'},{c:'#b64a3c',p:'stripe'},{c:'#3f6d8e',p:'diamond'},{c:'#c9a03d',p:'moon'},{c:'#5c4a7a',p:'cross'},{c:'#4d4d55',p:'plain'},{c:'#7a9a5a',p:'dots'},{c:'#c97aa0',p:'stripe'},{c:'#e0e0e0',p:'diamond'}];

/* 面具之下的長相：每局隨機。有疤痕的長相只會分配給誠實的人。 */
const FACES={
 granny:{desc:'矮小的老婆婆，滿頭白髮',av:{skin:0,hair:'gray',hc:3,build:0,mood:'smile',cl:4}},
 student:{desc:'戴眼鏡的乖巧學生',av:{skin:0,hair:'short',hc:0,glasses:1,build:0,mood:'smile',cl:0}},
 uncle:{desc:'滿臉倦容的大叔',av:{skin:1,hair:'gray',hc:3,build:1,mood:'worried',cl:3}},
 glam:{desc:'妝容華麗的年輕人',av:{skin:0,hair:'long',hc:4,lip:1,mood:'smile',cl:6}},
 scarA:{desc:'臉頰有燒傷疤痕的年輕木工',av:{skin:1,hair:'short',hc:0,scar:'cheek',mood:'flat',cl:3}},
 scarB:{desc:'從脖子到下巴有疤痕的中年女子',av:{skin:2,hair:'bun',hc:1,scar:'both',lip:1,mood:'smile',cl:2}},
 tattoo:{desc:'滿身刺青的壯漢',av:{skin:1,hair:'bald',tattoo:1,build:2,mood:'flat',cl:5}},
 teen:{desc:'活潑的少年，臉上有點痘痘',av:{skin:1,hair:'curly',hc:1,acne:1,build:0,mood:'smile',cl:1}},
 clerk:{desc:'穿襯衫的普通上班族',av:{skin:1,hair:'short',hc:1,suit:1,mood:'flat',cl:5}}
};
const SCAR_FACES=['scarA','scarB'];

/* 9 位 NPC，每局抽 6 位。kind：honest 誠實／snob 勢利但守約／fraud 詐欺／raider 掠奪者。 */
const MNPC=[
{id:'bell',name:'銅鈴',kind:'honest',voice:'慢吞吞，常說「慢慢來」',pride:0,temper:0,faces:['teen','tattoo','scarA','glam'],token:'lifesaver',
 greet:['「慢慢來，不急，看看吧。」','「貨都在，慢慢挑。」'],pref:{sincere:2,polite:1,crisp:0,haggle:-1,mock:-3},
 T:{source:{m:1,k:'good',c:'他主動說明藥的缺點（吃了會想睡）',t:'「這批藥是我自己配的，用老藥鋪的方子。效果不錯，但有個缺點：吃了會想睡，千萬別在要打架前吃。」'},
    news:{m:1,t:'「慢慢來，大家都不容易。倒是你們，還撐得住嗎？」'},
    neighbor:{m:0,k:'good',c:'他不愛評論別人，叫你自己判斷',t:'「我不愛說別人壞話。你自己看、自己聽、自己比。」'},
    half:{m:1,k:'good',c:'報價前後一致，願意寫單子',t:'「先付一半？可以。我寫張單子給你，價錢前後不會變。」'}},
 warm:'「你說話舒服，慢慢來，我多留一點給你。」',cold:'「嗯……你有點急。慢慢來。」'},
{id:'match',name:'火柴',kind:'fraud',voice:'油腔滑調，一直誇你是行家',pride:0,temper:0,faces:['granny','uncle','teen','tattoo'],token:'',
 greet:['「哎呀這位行家！您一看就識貨！」','「貴客！過來看看，今天只給懂行的人！」'],pref:{sincere:1,polite:2,crisp:-1,haggle:0,mock:-3},
 T:{source:{m:1,k:'flaw',c:'他只誇你是行家，沒有回答貨源，一直催你快付',t:'「哎呀，您是行家，這還需要問嗎？來來來，快點付，再慢就被搶光了！」'},
    news:{m:1,k:'flaw',c:'他滿口讚美，但沒有說任何具體的事',t:'「託您的福，生意興隆！您是貴人！您一出現，我就知道今天走運！」'},
    neighbor:{m:1,k:'flaw',c:'他貶低同行，只說自己的好',t:'「隔壁都是外行，只有我識貨！跟他們買會吃虧的！」'},
    half:{m:1,k:'flaw',c:'他不接受先付一半，催你全額付清',t:'「一半？哎呀何必見外，全額付了我給您更多！快快快！」'}},
 warm:'「您真是爽快人！下次我一定留最好的給您！」',cold:'「欸，別這樣嘛，都是朋友。」'},
{id:'anvil',name:'鐵砧',kind:'honest',voice:'粗聲罵人，口頭禪是「少廢話」',pride:1,temper:1,faces:['granny','scarB','student','uncle'],token:'plate',
 greet:['「看什麼看！要買就買，少廢話！」','「喂！別擋路！」'],pref:{sincere:1,polite:0,crisp:2,haggle:0,mock:-9},
 T:{source:{m:1,k:'good',c:'他罵歸罵，願意讓你先驗貨',t:'「少廢話！這批是我自己打的，鐵是回收的，品質你自己驗。想驗就驗，我不怕！」'},
    news:{m:0,t:'「吵死了！……還行，爐子沒滅就是還行。」'},
    neighbor:{m:0,k:'good',c:'他不談別人，只談自己的活兒',t:'「各做各的生意，少問閒話！」'},
    half:{m:1,k:'good',c:'報價清楚，要你先驗貨再付第二半',t:'「一半？可以，但貨你先驗過，驗完再付第二半。少廢話！」'}},
 warm:'「哼……你這人倒是乾脆。」',cold:'「吵什麼吵！滾遠一點！」'},
{id:'lamp',name:'灰燈',kind:'raider',voice:'輕聲細語，非常客氣',pride:1,temper:0,faces:['student','tattoo','granny','clerk'],token:'',
 greet:['「晚安，打擾您了，真是辛苦呢。」','「您好，今晚的風真冷，不是嗎？」'],pref:{sincere:1,polite:2,crisp:-1,haggle:-1,mock:-9},
 T:{source:{m:1,k:'flaw',c:'他避開自己的事，反過來問你們住哪、有幾個人',t:'「我的貨不重要啦。倒是您們住哪一層呢？一起住的人多嗎？」'},
    news:{m:1,k:'flaw',c:'他一直問你們有幾個人、晚上有沒有人守夜',t:'「我很好呀。您們幾個人一起生活呢？晚上有人守夜嗎？」'},
    neighbor:{m:1,k:'flaw',c:'他轉而問你們的房門牢不牢',t:'「大家都挺好的。對了，您們房間的門牢固嗎？」'},
    half:{m:1,k:'flaw',c:'他問你們幾個人去拿貨、住哪裡',t:'「好啊好啊。那您們幾個人去取貨呢？我送您們回去吧？」'}},
 warm:'「您真是個好人。我一定要多陪陪您。」',cold:'「真遺憾……我會記得的。」'},
{id:'honey',name:'蜜糖',kind:'snob',voice:'甜膩撒嬌，叫你「親愛的」',pride:1,temper:1,faces:['uncle','tattoo','clerk','teen'],token:'coupon',
 greet:['「哎呀~親愛的~來看看嘛~」','「親愛的~今天帶了多少誠意呢~」'],pref:{sincere:0,polite:1,crisp:-1,haggle:-2,mock:-9},
 T:{source:{m:0,k:'good',c:'她句句提價錢，說「價錢高才有好貨」',t:'「哎呀親愛的~貨嘛，都是好貨啦~價錢高一點才有好貨呀~」'},
    news:{m:0,t:'「最近呀，只跟出手大方的客人聊天呢~」'},
    neighbor:{m:0,t:'「隔壁？寒酸死了，不想提~」'},
    half:{m:-1,k:'good',c:'她說誠意不夠就只給一半的好臉色',t:'「一半？親愛的，一半的誠意只能換一半的笑容喔~」'}},
 warm:'「親愛的真有眼光~下次給你留最好的~」',cold:'「哼~沒誠意的客人，我不喜歡~」'},
{id:'echo',name:'回聲',kind:'honest',voice:'短句、很少說話',pride:0,temper:0,faces:['glam','scarA','teen','clerk'],token:'intel',
 greet:['「……」','「……要什麼。」'],pref:{sincere:1,polite:1,crisp:-1,haggle:-1,mock:-3},
 T:{source:{m:1,k:'good',c:'話很少，但貨源很具體、每次說的一樣',t:'「……北坡礦場。」'},
    news:{m:0,priv:1,t:'「……還好。」'},
    neighbor:{m:0,priv:1,t:'「……不知道。」'},
    half:{m:1,k:'good',c:'他說可以，要分兩次付',t:'「……可以。分兩次。」'}},
 warm:'「……你，還行。」',cold:'「……別問了。」'},
{id:'crane',name:'紙鶴',kind:'honest',voice:'很客氣，一直說「對不起」',pride:0,temper:0,faces:['tattoo','uncle','scarB','glam'],token:'charm',
 greet:['「啊、對不起！請、請看看……」','「對不起打擾您，貨在這裡。」'],pref:{sincere:1,polite:2,crisp:-1,haggle:-2,mock:-3},
 T:{source:{m:1,k:'good',c:'他先說出貨的缺點（比較舊），請你檢查',t:'「對、對不起，這批是我去舊倉庫撿回來的，可能有點舊，請您一定要檢查！」'},
    news:{m:1,t:'「啊，對不起，我最近有點怕，晚上睡不著……」'},
    neighbor:{m:0,t:'「對、對不起，我不太敢評論別人……」'},
    half:{m:1,k:'good',c:'他主動提議分三次付，怕你吃虧',t:'「一半的話……對不起，我怕您吃虧，我們分三次好嗎？」'}},
 warm:'「謝、謝謝您！您真是太好了！」',cold:'「對不起……是我哪裡做錯了嗎……」'},
{id:'abacus',name:'算盤',kind:'honest',voice:'精明，每句話都帶數字',pride:1,temper:0,faces:['student','granny','scarA','clerk'],token:'ledger',
 greet:['「三點一份，五點兩份。要幾份？」','「來吧，我先報價，你再決定。」'],pref:{sincere:1,polite:0,crisp:2,haggle:1,mock:-9},
 T:{source:{m:1,k:'good',c:'他把進價、運費、售價算給你看，數字一致',t:'「進價 3 點，運費 1 點，所以賣 5 點。這是帳，您可以看。」'},
    news:{m:0,t:'「最近物價漲兩成，我的利潤跌一成。就這樣。」'},
    neighbor:{m:0,k:'good',c:'他不評論別人，只說自己的價固定',t:'「別人的帳我不評論，我的價是固定的。」'},
    half:{m:1,k:'good',c:'他同意先付一半，並開兩聯收據',t:'「一半可以。收據兩聯，您留一聯。」'}},
 warm:'「算得清楚的客人，我喜歡。」',cold:'「這個數字，我不能接受。」'},
{id:'fox',name:'狐面',kind:'fraud',voice:'熱情大方，什麼都敢答應',pride:0,temper:0,faces:['student','clerk','teen','glam'],token:'',
 greet:['「歡迎歡迎！我們這裡什麼都有！」','「朋友！過來過來，我給你最好的價！」'],pref:{sincere:2,polite:1,crisp:0,haggle:-1,mock:-3},
 T:{source:{m:1,k:'flaw',c:'第一次說貨源是「北邊倉庫」',t:'「貨？北邊倉庫來的，今早才到。」'},
    source2:{m:1,k:'flaw',c:'他兩次說法不一樣（北邊倉庫／東邊碼頭）',t:'「貨？東邊碼頭啊，昨天的船。」'},
    news:{m:1,t:'「好得很！你想要什麼，我都能幫你弄到！」'},
    neighbor:{m:1,k:'flaw',c:'他什麼都敢保證，說「包你滿意」',t:'「隔壁？別理他們，跟我買，包你滿意！什麼都能保證！」'},
    half:{m:1,k:'flaw',c:'他滿口答應，但沒說清楚怎麼交貨',t:'「一半？沒問題！明天、後天、隨時都行！」'}},
 warm:'「朋友就是朋友！我一定幫你！」',cold:'「欸，別這樣，我可是掏心掏肺的。」'}
];
