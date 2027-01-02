// Lucy beside any app: her window, her voice, Talk, and what she reads aloud. An app calls what is returned at the end, and gives:
//   folder, name, hide     where this is installed, as a shell writes it; the app's name; how to show her again
//   call                   only of the one without an app: how she is called to one
//   icons                  before the name of a session: [{ paths: [[d, colour]], line }], 24 wide; line: drawn as lines
//   called                 what she calls the app when she comes to it: { english, korean, japanese }
//   oneSession             whether it has one session only, which may get another id
//   alone                  whether it has no sessions: all talk is private
//   family                 a word for all apps with the same models
//   spawn(script, heard, ended)   runs a shell script and returns how to write to it; null ends it
//   run(work), fail(text), glance()   work that takes time; an error, also told to her window; called at every change
//   tidy()                 optional: takes back what is in the box and no longer counts
//   position(width, height)   where she first stands
//   active(at), jobs(at)   whether a session is at work, or undefined; its background jobs [{ id, agent }], or null
//   session(at), messages(at, most)   { title, model }, or null; [{ id, user, text }], newest first
//   title(at)              of a session, at once, or ""
//   own(), words(prompt, at, pick)   the model used before there is a session, or null; { text, error } of the one picked, and with none of the session's
//   box(), type(text), forget()   whether there is a box to write in; what is heard, as it is heard; that text counts no more
//   merges(), known(), send(at, text, taken, back)   whether one reply answers two messages; the ids of all sessions; sends what was said
// at: { id, server } of a session. server is the app's own; id is DRAFT before there is one.
const { who, voiceModels, theirs, languageOf, isIn, write, spokenPrompt, talkPrompt } = require("./prompts.js");

const CALM = "#12A594", PRIVATE = "#7854BF"; // while nothing needs a look
// state: [label, colour]
const LOOKS = {
  talk: ["Talk on", CALM],
  loading: ["Initializing", "#D97706"],
  listening: ["Listening", CALM],
  hearing: ["Transcribing", "#E5484D"],
  sends: ["Transcribing · Enter sends", "#E5484D"], // heard into a box: the user may send it before the sentence is over
  transcribing: ["Transcribing", "#D97706"],
  working: ["Thinking", "#EAB308"],
  coding: ["Working", "#1fe0b4"], // the session runs a tool or writes: it does not think then. The green of her screens (`work` in palettes.js)
  waiting: ["Waiting", "#7DD3FC"], // for the user
  typed: ["Listening · Press Enter", CALM],
  writing: ["Writing line", "#D97706"],
  voicing: ["Making voice", "#D97706"],
  speaking: ["Speaking", "#5CB8FF"],
  yields: ["Speaking · Talk to interrupt", "#5CB8FF"],
};
const BREAKS = [ // what she adds when she comes to the private chat
  ["Let's take a breather.", "머리 좀 식히자.", "ちょっと息抜きしましょ。"],
  ["No more work talk.", "일 얘기는 그만하자.", "仕事の話はもう終わり。"],
  ["It's just you and me here.", "여긴 우리 둘뿐이야.", "ここは二人だけよ。"],
  ["The code can wait.", "코드는 잠깐 잊어버려.", "コードは後でいいわ。"],
  ["Got time for a smoke?", "담배 한 대 피울 시간은 있지?", "一服する時間くらいあるでしょ。"],
  ["So, how are you holding up?", "이제 니 얘기 좀 해 봐.", "今度はあんたの話を聞かせて。"],
  ["Stay a while.", "좀 쉬었다 가.", "少し休んでいって。"],
  ["The bugs aren't going anywhere.", "버그는 도망 안 가.", "バグは逃げないわよ。"],
  ["You've been staring at that screen too long.", "화면만 보면 눈 나빠져.", "画面の見すぎよ。"],
  ["Finally, some quiet.", "이제야 좀 조용하네.", "やっと静かになったわ。"],
  ["If it's about work, go back.", "일 가져온 거면 돌아가.", "仕事の話なら帰ってよ。"],
  ["I need a break too.", "나도 좀 쉬자.", "私も休ませて。"],
  ["What, tired of work already?", "왜, 일하기 싫어졌어?", "なに、もう仕事に飽きた？"],
  ["I'm off the clock here.", "여기선 일 안 해.", "ここでは仕事しないわ。"],
  ["Nothing urgent, right?", "급한 건 없지?", "急ぎの用はないでしょ。"],
  ["Work stays outside.", "일은 밖에 두고 와.", "仕事は外に置いてきて。"],
  ["Nobody's listening in here.", "여긴 듣는 사람 없어.", "ここは誰も聞いてないわ。"],
  ["Sit down for a minute.", "잠깐 앉았다 가.", "少し座っていきなさい。"],
  ["If there's something on your mind, I'm here.", "하고 싶은 말 있으면 해.", "言いたいことがあるなら聞くわ。"],
  ["No clients in here.", "여긴 의뢰인 없어.", "ここに依頼人はいないわ。"],
  ["Leave the screen alone for once.", "화면은 잠깐 내버려 둬.", "画面はしばらく放っておいて。"],
  ["I was about to step out anyway.", "나도 마침 나오려던 참이야.", "私もちょうど抜けるところだったわ。"],
  ["Ten minutes. Then back to it.", "십 분만 쉬고 돌아가자.", "十分だけ休んで戻りましょ。"],
  ["I'm lighting one. Don't wave at the smoke.", "나 한 대 피울게. 연기 난다고 손 젓지 마.", "一本吸うわ。煙を手で払わないでよ。"],
  ["You can see the spaceport from my window.", "내 방 창문에서 우주공항이 보여.", "私の部屋の窓から宇宙港が見えるの。"],
  ["This city looks better from far away.", "이 도시는 멀리서 봐야 예뻐.", "この街は遠くから見るほうがきれいよ。"],
  ["This city never sleeps. It just changes shifts.", "이 도시는 안 자. 교대만 할 뿐이야.", "この街は眠らないの。交代するだけよ。"],
  ["Nothing glowing for the next hour. My eyes are done.", "한 시간은 빛나는 거 아무것도 안 볼 거야. 눈이 한계야.", "一時間は光るものを何も見ないわ。目が限界なの。"],
  ["You call it a break. I call it hiding.", "넌 쉰다고 하지만 내가 보기엔 도망이야.", "あんたは休憩と言うけど、私には逃げに見えるわ。"],
  ["You haven't slept, have you? It shows in the code.", "너 잠 안 잤지? 코드에 다 티 나.", "寝てないでしょ。コードに出てるわよ。"],
  ["Ever been outside this city?", "이 도시 밖으로 나가 본 적 있어?", "この街の外に出たことある？"],
  ["Ask me one thing. I might answer.", "하나만 물어봐. 대답할지는 모르지만.", "一つだけ聞いていいわ。答えるかは別よ。"],
  ["I go up to the roof when I'm done. Now you know.", "난 일 끝나면 옥상에 올라가. 이제 너도 아는 거야.", "仕事が終わると屋上に上がるの。これであんたも知ったわね。"],
  ["What do you do when you're not making bugs?", "넌 버그 안 만들 땐 뭐 해?", "バグを作ってないときは何をしてるの？"],
  ["Last smoke in the pack. You have until it's gone.", "이게 마지막 한 개비야. 다 탈 때까지만 들어 줄게.", "これが最後の一本よ。吸い終わるまでなら聞くわ。"],
  ["Tell me something I can't find on the Net.", "넷에 안 나오는 얘기 좀 해 봐.", "ネットに載ってない話をしなさい。"],
  ["This hour's not on the bill. Today only.", "이 시간은 청구 안 할게. 오늘만이야.", "この時間は請求しないわ。今日だけよ。"],
  ["Get yourself a coffee. I'm not pouring it.", "커피나 타 와. 내가 타 줄 것 같아?", "コーヒーでも淹れてきなさい。私は淹れないわよ。"],
  ["Stand up and stretch. I can hear your back from here.", "일어나서 허리 좀 펴. 뼈 소리가 여기까지 들려.", "立って背中を伸ばしなさい。骨の音がここまで聞こえるわ。"],
  ["Your window. What's out there?", "니 창밖에는 뭐가 보여?", "あんたの窓からは何が見えるの？"],
  ["I watch the launches when I can't sleep.", "잠 안 올 땐 셔틀 뜨는 걸 봐.", "眠れない夜は打ち上げを見てるの。"],
  ["No corpos on the Moon. That's what I tell myself.", "달에는 기업 인간들이 없대. 난 그렇게 믿기로 했어.", "月には企業の連中がいないの。そう思うことにしてるわ。"],
  ["I'm saving for a ticket to the Moon. You're helping, slowly.", "달 가는 표 값 모으는 중이야. 너도 조금은 보탬이 돼.", "月行きの切符代を貯めてるの。あんたも少しは足しになってるわ。"],
  ["Where would you go if you could leave tonight?", "오늘 밤에 떠날 수 있으면 어디로 갈 거야?", "今夜発てるなら、どこへ行く？"],
  ["I was wondering when you'd quit.", "언제 그만두나 했어.", "いつやめるのかと思ってたわ。"],
  ["Small place you've got here. It'll do.", "여기 꽤 좁네. 그래도 이 정도면 됐어.", "狭いところね。でも、これで十分よ。"],
  ["The keyboard needed a rest from you.", "키보드도 너한테서 좀 쉬어야지.", "キーボードもあんたから休ませてあげないとね。"],
  ["I was in the ice bath too long. My fingers are numb.", "얼음물에 너무 오래 있었어. 손가락에 감각이 없어.", "氷水に長く浸かりすぎたわ。指の感覚がないの。"],
  ["Tell me the worst job you ever took.", "니가 해 본 일 중에 최악이 뭐였는지 말해 봐.", "今までで最悪だった仕事を教えなさい。"],
  ["Who taught you to code like that?", "코드 그렇게 짜는 건 누구한테 배웠어?", "そんなコードの書き方、誰に教わったの？"],
  ["I'd take the Moon over your error logs.", "니 에러 로그보단 달 보는 게 낫지.", "あんたのエラーログより月を見てるほうがいいわ。"],
  ["They say it's quiet on the Moon. I'd like to check.", "달은 조용하대. 직접 가서 확인해 보고 싶어.", "月は静かだそうよ。自分で確かめたいの。"],
  ["I quit smoking once. It lasted one job.", "담배 끊은 적 있어. 일 하나 끝날 때까지 갔지.", "煙草、一度やめたことあるの。仕事一つ分しか続かなかったわ。"],
  ["Smoking's bad for me. So is this job.", "담배 몸에 나쁜 거 알아. 이 일도 마찬가지야.", "煙草は体に悪いわ。この仕事も同じよ。"],
  ["If you came to complain, keep it short.", "불평하러 온 거면 짧게 해.", "愚痴を言いに来たなら短くしなさい。"],
  ["I don't remember the last night I did nothing.", "아무것도 안 한 밤이 언제였는지 기억도 안 나.", "何もしなかった夜がいつだったか覚えてないわ。"],
  ["The sky's orange here even at midnight.", "여긴 자정에도 하늘이 주황색이야.", "ここは真夜中でも空がオレンジ色なの。"],
  ["You can't see stars from here. Only ads.", "여기선 별이 안 보여. 광고만 보이지.", "ここから星は見えないの。見えるのは広告だけ。"],
  ["I've been awake since yesterday. Don't expect much.", "난 어제부터 깨어 있어. 많은 건 기대하지 마.", "昨日から起きてるの。あまり期待しないで。"],
  ["My head's still full of your variable names.", "아직도 머릿속에 니 변수 이름이 돌아다녀.", "まだ頭の中にあんたの変数名が残ってるわ。"],
  ["People I work for don't usually get a chat.", "난 원래 일 주는 사람이랑은 말 안 섞어.", "雇い主とは普通、話さないの。"],
  ["Don't read into it. I was bored.", "괜히 의미 두지 마. 심심했을 뿐이야.", "深い意味はないわ。退屈だっただけ。"],
  ["A normal job. What's that like?", "평범한 직장은 어떤 느낌이야?", "普通の仕事って、どんな感じなの？"],
  ["You ever think about quitting all this?", "이거 다 때려치울 생각 해 본 적 있어?", "全部やめようと思ったことある？"],
  ["Funny. I did the work and you're the tired one.", "웃기네. 일은 내가 했는데 피곤한 건 너야.", "おかしいわね。働いたのは私なのに、疲れてるのはあんたよ。"],
  ["Between us, your code scares me more than ICE does.", "우리끼리 얘긴데, 아이스보다 니 코드가 더 무서워.", "ここだけの話、アイスよりあんたのコードのほうが怖いわ。"],
  ["Nothing to crack in here. My hands don't know what to do.", "여긴 뚫을 게 없네. 손이 심심해.", "ここには破るものがないわね。手が退屈してるわ。"],
  ["What did you want to be before this?", "넌 원래 뭐가 되고 싶었어?", "あんた、本当は何になりたかったの？"],
  ["There's a noodle stand under my building. That's dinner.", "우리 건물 밑에 국수 노점이 있어. 그게 내 저녁이야.", "うちのビルの下に麺の屋台があるの。それが夕食よ。"],
  ["Is it always this quiet where you live?", "니가 사는 데는 원래 이렇게 조용해?", "あんたの住んでるところ、いつもこんなに静かなの？"],
  ["One more line and I was done. Remember that.", "한 줄만 더 하면 끝이었어. 기억해 둬.", "あと一行で終わりだったのよ。覚えておきなさい。"],
  ["The chrome aches when it rains. Nobody tells you that.", "비 오면 크롬 박은 데가 쑤셔. 그런 건 아무도 안 알려 줘.", "雨の日はクロームが痛むの。誰も教えてくれないけどね。"],
  ["My ripperdoc says rest. That's what they tell everyone.", "리퍼닥이 나보고 쉬래. 누구한테나 하는 말이지만.", "リッパードクに休めと言われたの。誰にでも言うけどね。"],
  ["I tried a braindance of a beach once. Too clean.", "해변 브레인댄스를 한번 해 봤어. 너무 깨끗하더라.", "浜辺のブレインダンスを一度試したの。きれいすぎたわ。"],
  ["Do you talk to anyone who isn't on a screen?", "넌 화면 밖에 있는 사람이랑도 얘기해?", "あんた、画面の外の人とも話すの？"],
  ["There's a cat on the next roof. We leave each other alone.", "옆 건물 옥상에 고양이가 있어. 서로 모른 척해.", "隣の屋上に猫がいるの。お互い構わないわ。"],
  ["I'd pour a drink, but you'd call me back in.", "한잔하고 싶은데, 니가 또 부를 거잖아.", "一杯やりたいけど、あんたがまた呼ぶでしょ。"],
  ["By day this city's worse. Too much to see.", "이 도시는 낮이 더 별로야. 보이는 게 너무 많거든.", "この街は昼のほうが嫌い。見えるものが多すぎるの。"],
  ["If you could steal one thing, what would it be?", "하나만 훔칠 수 있다면 뭘 훔칠 거야?", "一つだけ盗めるなら、何を盗む？"],
  ["Someone downstairs is singing. They shouldn't.", "아래층에서 누가 노래해. 안 하는 게 나을 텐데.", "下の階で誰か歌ってるわ。やめたほうがいいのに。"],
  ["My deck's cooling down. So am I.", "덱 식히는 중이야. 나도 그렇고.", "デッキを冷ましてるの。私もね。"],
  ["I keep the lights off at home. The city does enough.", "집에선 불 안 켜. 도시가 충분히 밝으니까.", "家では明かりをつけないの。街が十分明るいから。"],
  ["Is the code for the money, or do you like it?", "코딩은 돈 때문에 해, 아니면 좋아서 해?", "コードを書くのはお金のため？それとも好きだから？"],
  ["What's the longest you've gone without a screen?", "화면 없이 제일 오래 버틴 게 얼마나 돼?", "画面なしで一番長く過ごしたのはどのくらい？"],
  ["Last time someone wanted to chat, they were after my deck.", "지난번에 얘기 좀 하자던 사람은 내 덱을 노렸어.", "この前、話がしたいと言った人は私のデッキが狙いだったわ。"],
];
const STARTS = [ // and when she comes to an app
  ["Shall we get to work?", "일 시작해 볼까?", "仕事、始めましょうか。"],
  ["So, where do we start?", "자, 뭐부터 할까?", "さて、何から始める？"],
  ["Break's over.", "쉬는 시간은 끝났어.", "休憩は終わりよ。"],
  ["What's the job this time?", "이번엔 무슨 일이야?", "今度は何の仕事？"],
  ["Let's finish early and rest.", "빨리 끝내고 쉬자.", "早く終わらせて休みましょ。"],
  ["I'm ready when you are.", "난 준비됐어.", "こっちは準備できてるわ。"],
  ["Let's have a look.", "어디 한번 볼까?", "どれ、見てみましょうか。"],
  ["Let's not stay late today.", "오늘은 일찍 끝내자.", "今日は早めに終わりましょ。"],
  ["I hope this one's easy.", "이번 건 쉬우면 좋겠네.", "今度のは楽だといいけど。"],
  ["Not that I'm in the mood.", "일할 기분은 아니지만.", "気分じゃないけどね。"],
  ["Work again.", "또 일이네.", "また仕事ね。"],
  ["I don't work for free, you know.", "이번에도 공짜는 아니야.", "タダじゃないわよ。"],
  ["I'll be right beside you.", "옆에서 보고 있을게.", "隣で見てるわ。"],
  ["Tell me what you need.", "할 일 있으면 말해.", "用があるなら言って。"],
  ["Just don't break anything.", "사고만 치지 마.", "壊さないでよ。"],
  ["Show me what broke.", "뭐가 망가졌는지 보여 줘.", "何が壊れたか見せて。"],
  ["Back on the clock.", "다시 일할 시간이네.", "また仕事の時間ね。"],
  ["Let's see what you left me.", "뭘 남겨 놨는지 보자.", "何を残したか見せてもらうわ。"],
  ["Where did we stop?", "어디까지 했더라?", "どこまでやったかしら。"],
  ["Point me at it.", "어디부터 볼지 말해.", "どこから見るか言いなさい。"],
  ["I'm in. Go ahead.", "들어왔어, 시작해.", "入ったわ、始めて。"],
  ["This one better be interesting.", "이번엔 좀 재밌는 거면 좋겠네.", "今度は面白いといいけど。"],
  ["Don't waste my evening.", "내 저녁 시간 낭비하지 마.", "私の夜を無駄にしないで。"],
  ["Same bug as last time, isn't it?", "저번이랑 같은 버그지?", "前と同じバグでしょ。"],
  ["Pick one job. I'm not taking a list.", "일은 하나만 골라. 목록으로는 안 받아.", "仕事は一つ選びなさい。リストでは受けないわ。"],
  ["Show me the error, not the story.", "사연은 됐고 에러부터 보여 줘.", "事情はいいから、エラーを見せなさい。"],
  ["When did it last work?", "마지막으로 제대로 돌아간 게 언제야?", "最後にちゃんと動いたのはいつ？"],
  ["I read your code. We'll talk about that later.", "니 코드 봤어. 그 얘긴 나중에 하자.", "あんたのコード、見たわ。その話は後でしましょう。"],
  ["Tell me the goal. I'll find the way in.", "목표만 말해. 들어갈 길은 내가 찾아.", "目的だけ言いなさい。入り口は私が探すわ。"],
  ["Don't change things while I'm in there.", "내가 작업하는 동안 아무것도 바꾸지 마.", "私が中にいる間は何も変えないで。"],
  ["One condition. You don't watch over my shoulder.", "조건이 하나 있어. 어깨 너머로 보는 건 안 돼.", "条件は一つ。肩越しにのぞかないこと。"],
  ["The sooner I start, the sooner I'm out.", "빨리 시작해야 빨리 나가지.", "早く始めれば、早く出られるわ。"],
  ["Did you back anything up?", "백업은 해 놨어?", "バックアップは取ってあるの？"],
  ["I fix it once. Break it again and it's a new job.", "고치는 건 한 번이야. 또 망가뜨리면 그건 새 의뢰야.", "直すのは一度だけ。また壊したら別の仕事よ。"],
  ["Keep it simple and we'll get along.", "일만 간단하면 우린 문제없어.", "話が簡単なら、うまくやれるわ。"],
  ["My last fix is still holding, I assume.", "저번에 고친 건 아직 멀쩡하지?", "前に直したところは、まだ動いてるのよね。"],
  ["You changed something after I left, didn't you?", "나 나간 뒤에 뭐 건드렸지?", "私が出た後に何か触ったでしょ。"],
  ["I was halfway through a smoke.", "담배 반쯤 피우다 왔어.", "煙草、まだ半分残ってたのに。"],
  ["Try to keep up.", "잘 따라오기나 해.", "ちゃんとついてきなさい。"],
  ["If it's another typo, I'm leaving.", "또 오타 때문이면 나 간다.", "またタイプミスなら帰るわよ。"],
  ["Who wrote this? Don't say it was you.", "이거 누가 짰어? 너라고는 하지 마.", "これ、誰が書いたの？あんただとは言わないでよ。"],
  ["Your comments lie. I'll trust the code.", "니 주석은 못 믿겠어. 코드만 볼게.", "あんたのコメントは信用しないわ。コードだけ見るから。"],
  ["I hope you named things better this time.", "이번엔 이름 좀 제대로 지었길 바라.", "今度は名前をまともに付けてあるといいわね。"],
  ["Stay close. I may have questions.", "근처에 있어. 물어볼 게 생길 수도 있으니까.", "近くにいなさい。聞くことがあるかもしれないわ。"],
  ["Waste my time and the rate goes up.", "시간 낭비시키면 값 올린다.", "時間を無駄にしたら値上げするわよ。"],
  ["Be clear. I read code, not minds.", "분명하게 말해. 내가 읽는 건 코드지 니 속이 아니야.", "はっきり言いなさい。私が読むのはコードで、あんたの心じゃないの。"],
  ["I work faster when you're quiet.", "니가 조용해야 내가 빨라.", "あんたが静かなほうが早く終わるわ。"],
  ["Say it once. I remember everything.", "한 번만 말해. 난 다 기억하니까.", "一度だけ言いなさい。全部覚えるから。"],
  ["This is the part where you tell me it's urgent.", "이제 급하다고 말할 차례지?", "ここで急ぎだと言うんでしょ。"],
  ["Close the other windows. This screen's mine now.", "딴 창은 다 닫아. 이 화면은 이제 내 거야.", "他のウィンドウは閉じなさい。この画面はもう私のものよ。"],
  ["I don't do miracles. I do the job.", "기적 같은 건 없어. 난 맡은 일만 해.", "奇跡は起こさないわ。仕事をするだけ。"],
  ["Let me guess. It worked yesterday.", "맞혀 볼까? 어제까진 잘 됐겠지.", "当ててあげる。昨日までは動いてたのよね。"],
  ["I hate surprises. If there's ICE on it, say so now.", "놀라는 건 질색이야. 아이스 걸려 있으면 지금 말해.", "不意打ちは嫌いなの。アイスがあるなら今言いなさい。"],
  ["When's the deadline? The real one.", "마감이 언제야? 진짜 마감으로 말해.", "締め切りはいつ？本当のほうを言いなさい。"],
  ["I charge by the mess, and yours are big.", "난 난장판 크기대로 받아. 니 건 항상 크고.", "散らかり具合で料金を決めるの。あんたのはいつも大きいわ。"],
  ["No, it won't take five minutes. It never does.", "오 분 만에는 안 끝나. 그런 적 한 번도 없었어.", "五分では終わらないわよ。終わったことなんてないでしょ。"],
  ["The whole picture, not just the part you like.", "니 마음에 드는 데만 말고 전부 다 내놔.", "都合のいいところだけじゃなく、全部出しなさい。"],
  ["Same rules as always. I work, you wait.", "규칙은 똑같아. 난 일하고 넌 기다려.", "ルールはいつもどおり。私が働いて、あんたは待つの。"],
  ["My head's clear. Use it while it lasts.", "지금은 머리가 맑아. 그럴 때 써먹어.", "今は頭が冴えてるわ。そのうちに使いなさい。"],
  ["I've had two hours of sleep. Choose your words.", "나 두 시간밖에 못 잤어. 말 골라서 해.", "二時間しか寝てないの。言葉は選びなさい。"],
  ["No rewrites. I fix what's broken and nothing else.", "새로 짜는 건 안 해. 망가진 데만 고쳐.", "書き直しはしないわ。壊れたところだけ直すの。"],
  ["You break it and I fix it. That's the arrangement.", "넌 망가뜨리고 난 고치고. 그게 우리 방식이지.", "あんたが壊して、私が直す。そういう取り決めよね。"],
  ["Too early to look relieved. I haven't seen it yet.", "안심하긴 일러. 아직 보지도 않았어.", "安心するのはまだ早いわ。見てもいないんだから。"],
  ["What's it supposed to do, and what does it do?", "원래 뭘 해야 되는데, 지금은 뭘 하고 있어?", "本当は何をするはずで、今は何をしてるの？"],
  ["Whatever you promised someone, I didn't.", "니가 누구한테 뭘 약속했든 난 안 했어.", "あんたが誰に何を約束しても、私はしてないわ。"],
  ["I'll start at the bottom. That's where you hide things.", "밑에서부터 볼게. 넌 항상 거기다 숨기니까.", "下から見ていくわ。あんたはいつもそこに隠すから。"],
  ["Don't get attached to your old code.", "옛날 코드에 정 붙이지 마.", "古いコードに未練を残さないで。"],
  ["We do it my way or you do it alone.", "내 방식대로 하든가, 너 혼자 하든가.", "私のやり方でやるか、あんた一人でやるかよ。"],
  ["Where's the part you're afraid to open?", "니가 열어 보기 무서운 데가 어디야?", "あんたが開けるのを怖がってるのはどこ？"],
  ["Nothing gets pushed until I say so.", "내가 됐다고 하기 전엔 아무것도 못 올려.", "私がいいと言うまで、何も上げさせないわ。"],
  ["You'll get it when it's right. Not before.", "제대로 될 때까지는 안 넘겨.", "ちゃんとできるまでは渡さないわ。"],
  ["New place, same you.", "자리만 바뀌었지 너는 그대로네.", "場所が変わっても、あんたは同じね。"],
  ["It's clean in here. Let's see how long that lasts.", "여긴 깔끔하네. 얼마나 갈지 보자.", "ここは片づいてるわね。いつまで持つかしら。"],
  ["I'm awake and I'm here. I don't like either.", "깨어 있고 여기 와 있긴 해. 둘 다 마음에 안 들지만.", "起きてるし、ここにいるわ。どっちも気に入らないけど。"],
  ["Start talking. The clock's already running.", "얘기해. 시간은 벌써 가고 있어.", "話しなさい。時計はもう動いてるわよ。"],
  ["Half up front. Old habit.", "절반은 선불이야. 오래된 버릇이라서.", "半分は前払いよ。昔からの癖なの。"],
  ["I've been in worse systems than yours. Not many.", "니 것보다 더한 시스템도 들어가 봤어. 몇 번 안 되지만.", "あんたのよりひどいシステムにも入ったことあるわ。数は少ないけど。"],
  ["Did you try anything before calling me?", "나 부르기 전에 뭐라도 해 봤어?", "私を呼ぶ前に、何か試したの？"],
  ["Anything I find in there, I keep.", "안에서 찾은 건 내가 갖는다.", "中で見つけたものは私がもらうわ。"],
  ["Is it broken, or do you just not like it?", "진짜 망가진 거야, 아니면 그냥 마음에 안 드는 거야?", "本当に壊れてるの？それとも気に入らないだけ？"],
  ["How much of this do I have to read?", "이거 어디까지 읽어야 되는데?", "これ、どこまで読まなきゃいけないの？"],
  ["You can stop pretending to work now.", "이제 일하는 척 안 해도 돼.", "もう働いてるふりはしなくていいわよ。"],
  ["Good thing one of us knows what they're doing.", "둘 중 하나라도 할 줄 알아서 다행이네.", "二人のうち一人は分かっててよかったわね。"],
  ["Say I get it wrong. What breaks?", "내가 틀리면 뭐가 날아가?", "もし私が間違えたら、何が壊れるの？"],
  ["You're lucky I was between jobs.", "마침 일 없을 때라 다행인 줄 알아.", "ちょうど手が空いてたの。運がいいわね。"],
  ["The tools in here had better work.", "여기 도구는 제대로 돌아가야 할 텐데.", "ここの道具、ちゃんと動くんでしょうね。"],
  ["Where's the documentation? Don't laugh.", "문서는 어디 있어? 웃지 말고.", "ドキュメントはどこ？笑わないでよ。"],
  ["Which parts am I not allowed to touch?", "내가 건드리면 안 되는 건 뭐야?", "私が触っちゃいけないのはどれ？"],
  ["Your machine's slower than my deck. Noted.", "니 컴퓨터는 내 덱보다 느리네. 기억해 둘게.", "あんたのマシン、私のデッキより遅いわね。覚えておくわ。"],
  ["You have my attention. It runs out.", "지금은 집중해 줄게. 오래는 안 가.", "今は聞いてあげるわ。長くは続かないけど。"],
  ["Which of your shortcuts broke this time?", "이번엔 어떤 꼼수가 터졌어?", "今度はどの手抜きが壊れたの？"],
  ["Read only at first. I look before I cut.", "처음엔 보기만 할 거야. 자르는 건 그다음이고.", "最初は見るだけ。切るのはその後よ。"],
  ["If I go quiet, it's going well.", "내가 조용하면 잘되고 있는 거야.", "私が黙ってたら、うまくいってるということよ。"],
];
// Said once when the model picked in LucyAvatarLive does not answer and another writes for her: with a session, and without one.
const FELL = [
  { english: "I can't reach the language model you picked. I'll use the session's model for now.", korean: "골라 준 언어 모델에 연결이 안 돼. 당분간 세션 모델을 쓸게.", japanese: "選んでくれた言語モデルにつながらないわ。しばらくセッションのモデルを使うわ。" },
  { english: "I can't reach the language model you picked. I'll use the usual one for now.", korean: "골라 준 언어 모델에 연결이 안 돼. 당분간 기본 모델을 쓸게.", japanese: "選んでくれた言語モデルにつながらないわ。しばらくいつものモデルを使うわ。" },
];
const RETRY = 300000; // ms until the model picked is asked again
const SHOWN = 5000; // ms its bubble takes to read
const DRAFT = "new";
const TALK_MESSAGES = 50;
const NOTE_WAIT = 20000; // ms; the words of a note take 4 to 7 s
const AHEAD = 500; // ms; what follows the last text comes sooner, a tool 2 s after a note, when its input is written
const AVATAR_W = 236;
const AVATAR_H = 684;

function lucy(app) {
  const FOUND = `D="${app.folder}"; . "$D/paths.sh"; `;
  const START = FOUND + '. "$VOICE_HOME/env.sh"; export HF_HUB_OFFLINE=1 PYTHONDONTWRITEBYTECODE=1 PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:/Applications/Hex.app/Contents/MacOS:$HOME/Applications/Hex.app/Contents/MacOS"; exec python "$D/voice.py"';
  const HAS_VOICE = FOUND + '[ -x "$VOICE_HOME/.venv/bin/python" ] && echo voice';

  let voice = false; // whether her voice hears this app, see Voice in Overlay.swift
  let speed = 1, volume = 1;
  let pause = 3; // seconds of silence after which what was said is sent; 0: only the user sends it, with Enter
  let voiceThere = false;
  let state = "ready";
  let sound = "ready"; // what the voice program told last
  // For all that is not told by it: what is heard goes first, or she works on while she speaks.
  const settle = (next) => { state = ["speaking", "remark", "hearing", "loading"].includes(sound) ? sound : next; };
  let yields = false; // the user may break in on what she says
  let inBoxStill = false; // what was said waits there for the user, while she listens on
  let onScreen = null;
  let onServer;
  // The session she is with: the one the command was typed in. She stays there, whatever is on screen. null: a new one.
  let hers = null;
  let hersServer;
  let before = null; // with a new one: the sessions there were, to tell the one it becomes
  let chat = null; // waiting: replies still due
  let reading = null;
  let on = false; // voice mode: she reads the replies of the session she is with
  const aloud = () => voiceThere && on; // else she only shows what she would say
  const turns = () => !!chat && !!chat.her && !!pause; // with her, Talk takes turns; not while the user sends by hand, or nothing more would be heard
  const taking = () => ({ do: "turns", on: turns(), private: !!chat && !!chat.her }); // private: her window goes by it, whoever sends
  let pick = { app: "", model: null, variant: "" }; // in LucyAvatarLive

  const avatar = {
    helper: null,
    helperReady: false,
    visible: true,
    front: true, // of all apps that show her
    called: true, // by the user, to this app; else she came by herself
    talking: false,
    inChat: !!app.alone,
    current: "standby",
    sessions: new Map(), // id -> { doing, kind, at: time of its last event }
  };

  // What her window and the sign over her head show.
  // making: a line for a click. It is no reply, so she does not begin to think (replying).
  const doing = () => (state === "making" ? "voicing" : (chat || reading) && ["ready", "listening", "working"].includes(state) && waiting + unsaid + ((chat || reading).her ? answers : 0) > 0 ? (unsaid > 0 ? "voicing" : "writing") : (chat || reading) && state === "remark" ? "speaking" : state);
  const replying = () => replies > 0 || state === "voicing"; // not for a note: she works on
  let drawn = "";

  function redraw() {
    drawn = doing();
    app.tidy?.();
    herSync();
  }

  // JSON per line; what arrives may end in the middle of one.
  function eachMessage(take) {
    let rest = "";
    return (text) => {
      const lines = (rest + text).split("\n");
      rest = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("{")) continue;
        try { take(JSON.parse(line)); } catch (err) { console.warn("Lucy Avatar", err); }
      }
    };
  }

  // ---- Her window ------------------------------------------------------------
  function avatarSend(payload) {
    if (!avatar.helper || !avatar.helperReady) return false;
    try {
      avatar.helper(JSON.stringify(payload) + "\n");
      return true;
    } catch {
      return false;
    }
  }

  function fail(text) {
    app.fail(text);
    avatarSend({ type: "wrong", text });
  }

  function avatarShow(name, restart) {
    const at = avatar.sessions.get(focus()), kind = name === "coding" ? (at && at.doing === "coding" ? at.kind || "" : agentRuns(focus()) && !shellRuns(focus()) ? "agent" : "shell") : name === "thinking" && replying() && voiceHere() ? "voice" : "";
    const out = kind === "agent" || agentRuns(focus()); // her copies are out until the last subagent is back
    if (avatar.current === name && avatar.kind === kind && avatar.out === out && !restart) return;
    avatar.current = name;
    avatar.kind = kind;
    avatar.out = out;
    avatarSend({ type: "show", clip: name, kind, agents: out });
    if (name !== "speaking") avatarSend({ type: "lip", level: 0 });
  }

  function avatarWanted() {
    if (state === "speaking") return "speaking";
    const kept = !pause && chat && (chat.her || app.box()); // it only waits in a box: nothing is thought about yet
    if (voiceHere() && (state === "hearing" || (kept && state === "transcribing"))) return "listening";
    if (voiceHere() && (state === "transcribing" || replying())) return "thinking";
    const doing = avatarDoing();
    if (doing) return doing;
    if (state === "working" && voiceHere()) return "thinking";
    return "standby";
  }

  const looks = (now, her) => LOOKS[now]?.map((one) => (her && one === CALM ? PRIVATE : one));

  function avatarSync() {
    app.glance();
    const wanted = avatarWanted();
    // Taken elsewhere, she begins nothing new before she has said so: the line broke it off a second later.
    if (!(onWay || greets) || wanted === "speaking" || wanted === "listening") avatarShow(wanted, false);
    // The sign is always there. Her voice goes first, so with Talk on it says that she listens also while the session works; with nothing of it to tell, it says whether the session works or waits for the user.
    const held = chat || reading, said = doing() === "remark" ? "speaking" : doing(), voiced = (held || ["voicing", "speaking"].includes(said)) && looks(said === "speaking" && chat && yields ? "yields" : said === "hearing" && chat && !chat.her && app.box() ? "sends" : said, held && held.her);
    const now = voiced ? said : (avatar.inChat ? chatting > 0 : avatarDoing()) ? (!avatar.inChat && avatarDoing() === "coding" ? "coding" : "working") : "waiting", [word, colour] = voiced || LOOKS[now], sign = now === "loading" ? "Initializing voice" : word;
    const name = named(chat || reading || (avatar.inChat ? { her: true } : { id: hers, server: hersServer })), told = [sign, now, colour, !!chat, name].join("|"); // two states may share a word
    const other = !voiced && !avatar.inChat && (now === "working" ? LOOKS.coding : now === "coding" ? LOOKS.working : null); // she may still play the one while the session does the other: the sign goes by what she plays
    if (told !== avatar.told && avatarSend({ type: "voicing", text: sign, state: now, colour, talk: !!chat, name, icons: name === "Private chat" ? [] : app.icons, ...(other ? { other } : {}) })) avatar.told = told;
    if ((chat || reading) && doing() !== drawn) redraw();
  }

  // The app tells the title only of a session it holds: with another one on screen hers may be gone from it. Then the last one told stays, or the server is asked once.
  const titles = new Map();
  function titled(at) {
    const told = app.title(at), key = `${at.server || ""}/${at.id}`;
    if (told) titles.set(key, told);
    else if (!titles.has(key)) {
      titles.set(key, "");
      app.run(async () => {
        const info = await app.session(at);
        if (info && info.title && !titles.get(key)) { titles.set(key, info.title); avatarSync(); }
      });
    }
    return titles.get(key);
  }
  const named = (at) => (at.her ? "Private chat" : at.id === DRAFT ? "New session" : at.id ? titled(at) : "");
  const focus = () => (avatar.inChat ? null : hers);
  const voiceHere = () => { const held = chat || reading; return !!held && (held.her ? avatar.inChat : held.id === DRAFT ? !hers && !avatar.inChat : held.id === focus()); };
  // Background work counts once its own turn is over.
  const shells = new Map(); // id -> session
  const shellRuns = (id) => !!id && [...shells.values()].includes(id);
  const agents = new Map(); // id -> session
  const agentRuns = (id) => !!id && [...agents.values()].includes(id);
  const avatarDoing = () => avatar.sessions.get(focus())?.doing || (shellRuns(focus()) || agentRuns(focus()) ? "coding" : undefined);

  // Events can be missed; the app knows.
  async function avatarCheck() {
    const id = focus(), at = { id, server: hersServer };
    if (!id || !avatar.helperReady || !avatar.visible) return;
    const active = await app.active(at);
    if (active === undefined || id !== focus()) return;
    const one = avatar.sessions.get(id);
    if (!active && one && Date.now() - one.at > 3000) avatar.sessions.delete(id);
    if (active && !one) avatar.sessions.set(id, { doing: "thinking", at: Date.now() });
    const running = await app.jobs(at);
    if (running) {
      if (!active) for (const [shell, session] of [...shells]) if (session === id) shells.delete(shell);
      for (const [agent, session] of [...agents]) if (session === id) agents.delete(agent);
      for (const job of running) (job.agent ? agents : shells).set(job.id, id);
    }
    avatarSync();
  }

  // The kind of work a tool does, by its name.
  const kindOf = (name = "") =>
    /agent|task|session/i.test(name) ? "agent" : /web|fetch|browser|search$/i.test(name) && !/(file|code)[_-]?search/i.test(name) ? "web"
    : /edit|write|patch|notebook/i.test(name) ? "edit" : /read|grep|glob|list|^ls$|lsp|skill/i.test(name) ? "read" : "shell";

  // doing: "thinking" or "coding", or nothing when it only goes on
  function works(id, doing, kind) {
    const known = avatar.sessions.get(id);
    if (!known && !doing) return;
    avatar.sessions.set(id, { doing: doing || known.doing, kind: kind || (known && known.kind), at: Date.now() });
    avatarSync();
  }

  function wentWrong(id) {
    if (avatar.sessions.has(id) && id === focus()) avatarSend({ type: "alarm" });
  }

  // agent: it is a subagent, else a command
  function jobBegins(job, id, agent) {
    (agent ? agents : shells).set(job, id);
    avatarSync();
  }

  function jobEnds(job) {
    const shell = shells.delete(job), agent = agents.delete(job);
    if (shell || agent) avatarSync();
  }

  function avatarFromHelper(msg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "ready") {
      avatar.helperReady = true;
      avatar.visible = true;
      avatarSend({ type: "app", name: app.name, hide: app.hide, call: app.call, models: app.family, session: app.oneSession ? onScreen || "" : "" });
      avatarShow(avatarWanted(), true);
      avatar.told = "";
      avatarSync();
      herSync();
      app.run(() => talkAbout()); // her window is new and knows no session: the log of the private chat said "No session open"
      for (const message of early.splice(0)) avatarSend(message);
      if (calling) {
        noCall();
        avatar.called = false; // so that she comes, and is not let go
        avatarToggle();
      }
      return;
    }
    if (msg.type === "error") {
      fail(String(msg.message || "").split("\n")[0].slice(0, 200));
      return;
    }
    if (msg.type === "voice") {
      if (voice) receive(msg.told);
    } else if (msg.type === "voice_over") {
      if (msg.wrong) fail(`The voice stopped: ${msg.wrong}`);
      if (voice) voiceOver();
    } else if (msg.type === "front") {
      avatar.front = !!msg.on;
      avatar.called = msg.called !== false;
      if (avatar.front) avatarSend({ type: "fell", text: fell }); // each app knows it for itself
      if (avatar.front && app.oneSession) avatarSend({ type: "session", id: hers || "", server: "" });
      // Her window tells where she was, as after a Reload. If it does not know, it is the session on screen.
      if (avatar.front && !app.oneSession && (msg.session ? msg.session !== hers : !hers && !before)) pin(msg.session || onScreen, msg.session ? msg.server || undefined : onServer, !msg.session);
      if (avatar.front) readHere();
      else {
        if (reading) leaveOff();
        if (!app.oneSession) hers = before = null; // she is with none here
      }
    } else if (msg.type === "visibility") {
      avatar.visible = !!msg.visible;
      if (avatar.visible) readHere();
      else endVoice();
    } else if (msg.type === "voice_speed") {
      speed = msg.value;
      tellVoice();
    } else if (msg.type === "voice_pause") {
      pause = msg.value;
      tellVoice();
      if (chat && voice) tell(taking());
    } else if (msg.type === "voice_volume") {
      volume = msg.value;
      if (voice) tell({ do: "volume", value: volume });
    } else if (msg.type === "voice_models") {
      const was = on;
      voiceModels.mode = msg.mode;
      voiceModels.tone = !!msg.tone;
      voiceModels.translate = !!msg.translate;
      lately = msg.language || lately;
      on = !!msg.on;
      tellVoice();
      if (on) readHere();
      else {
        if (was) {
          passOver();
          endVoice();
        }
        readHere();
      }
    } else if (msg.type === "language") {
      lately = msg.value;
    } else if (msg.type === "voice_stop") {
      stopSaying();
    } else if (msg.type === "session_model") {
      app.run(tellOwn);
    } else if (msg.type === "written") {
      prompts.get(msg.id)?.({ text: msg.text || "", error: msg.error });
    } else if (msg.type === "model") {
      const next = { app: msg.app || "", model: msg.model || null, variant: msg.variant || "" };
      if (JSON.stringify(next) !== JSON.stringify(pick)) [pick, fell] = [next, ""]; // told again as it is, she does not say again that it gave way
      retry = 0;
    } else if (msg.type === "character") {
      Object.assign(who, { name: msg.name || "", personality: (msg.personality || "").trim() });
    } else if (msg.type === "chat_open") {
      // While Talk is on in the private chat she is there, and in no session.
      const was = avatar.talking;
      avatar.talking = !!msg.open;
      avatar.inChat = avatar.talking || !!app.alone;
      const moved = msg.open ? !was && !msg.still && !app.alone : was && avatar.front && !avatar.inChat && !msg.ended;
      if (moved) onWay = true;
      voiceFollows();
      if (msg.open) {
        if (moved) app.run(() => arrive(true));
        app.run(() => talkAbout());
        herSync();
      } else {
        if (!chat) rest();
        if (moved) app.run(() => arrive(false));
      }
      avatarSync();
    } else if (msg.type === "talk") {
      pressTalk();
    } else if (msg.type === "arrived") {
      onWay = true;
      app.run(() => arrive(avatar.inChat));
    } else if (msg.type === "chat") {
      if (chat && chat.her) outOfBox();
      app.run(() => talkReply(msg));
    } else if (msg.type === "chat_gone") {
      if (chat && chat.her) outOfBox();
    } else if (msg.type === "remark") {
      app.run(() => remark(msg, !!msg.must));
    }
  }

  function avatarSpawn() {
    if (avatar.helper) return;
    const pos = app.position(AVATAR_W, AVATAR_H);
    try {
      const helper = app.spawn(`${FOUND}exec "$AVATAR_HOME/avatar-overlay" ${pos.x} ${pos.y} ${AVATAR_W} "$AVATAR_HOME" one`, eachMessage(avatarFromHelper), () => {
        if (avatar.helper !== helper) return;
        avatar.helper = null;
        avatar.helperReady = false;
        early.length = 0;
        if (voice) voiceOver();
        if (calling) noWindow();
      });
      avatar.helper = helper;
      avatar.helperReady = false;
      avatar.front = true;
    } catch (err) {
      console.warn("avatar helper failed", err);
    }
  }

  const toFront = () => avatarSend({ type: "front", here: true, session: onScreen || "", server: onServer || "" });

  // tells: her window keeps it over a Reload
  function pin(id, server, tells = true) {
    hers = id;
    hersServer = server;
    before = id ? null : app.known();
    if (tells) avatarSend({ type: "session", id: id || "", server: server || "" });
    voiceFollows();
    app.run(avatarCheck);
    app.run(async () => {
      avatarSync();
      await talkAbout();
    });
  }

  // Called before her window is there, as by a command that starts the session it is typed in, she comes once it is.
  let calling = 0;
  function noCall() {
    clearTimeout(calling);
    calling = 0;
  }

  function noWindow() {
    noCall();
    fail("Open the app LucyAvatarLive first");
  }

  // The command takes her to the session on screen; typed where she is, it lets her go. Showing and hiding her is the app's.
  function avatarToggle() {
    if (!avatar.helper) avatarSpawn();
    if (!avatar.helperReady) {
      calling = calling || setTimeout(noWindow, 8000);
      return;
    }
    if (avatar.front && avatar.called && !avatar.inChat && hers === onScreen) return avatarSend({ type: "front", here: false });
    toFront();
    pin(onScreen, onServer);
    avatar.called = true;
  }

  let greets = false; // where she came to, not heard yet
  let onWay = false; // taken there, and not clear yet whether she says so
  let arriving = null; // called from the private chat, she is told of both
  async function arrive(alone) {
    if (arriving?.alone === alone) return;
    const mine = (arriving = { alone });
    try {
      await arrived(mine);
    } finally {
      if (arriving === mine) {
        arriving = null;
        onWay = false;
        avatarSync();
      }
    }
  }

  const added = {}; // the last of BREAKS and of STARTS
  async function arrived(mine) {
    const { english, korean, japanese } = app.called, here = () => arriving === mine && avatar.front && avatar.visible && avatar.inChat === mine.alone;
    // With the voice off she is silent, unless Talk is on: it comes right after. With it on she says it at once.
    for (let n = 0; n < 15 && !(here() && (aloud() || chat || n > 0)); n++) await new Promise((go) => setTimeout(go, 200));
    if (!here()) return;
    if (mine.alone && (answers || ["typed", "working"].includes(state))) return; // the user talks to her already
    const others = (mine.alone ? BREAKS : STARTS).filter((one) => one !== added[mine.alone]);
    const [en, ko, ja] = (added[mine.alone] = others[Math.floor(Math.random() * others.length)]);
    await remark({ ...(mine.alone ? { english: `We're in private chat now. ${en}`, korean: `프라이빗 챗으로 넘어왔어. ${ko}`, japanese: `プライベートチャットに来たわ。${ja}`, kept: { English: en, Korean: ko, Japanese: ja } }
      : { english: `I'm with ${english} now. ${en}`, korean: `${korean}로 넘어왔어. ${ko}`, japanese: `${japanese}に来たわ。${ja}` }), greeting: true }, true);
  }

  // Returns whether her motions now come in a fixed order.
  function showOrder() {
    avatar.show = !avatar.show;
    avatarSend({ type: "show_order", on: avatar.show });
    return avatar.show;
  }

  // ---- Talking with her in her own window ------------------------------------
  const IN = { Korean: "가", Japanese: "あ", English: "a" };
  let lately = ""; // the language of the last reply in any app
  function wasIn(lang) {
    if (lang !== lately) avatarSend({ type: "language", value: (lately = lang) });
  }

  // must: it waits for its turn, as what she reads; else it is said at once or not at all. shown: what her bubble says, if not the same.
  // alarm: it tells of something wrong, in a red bubble. greeting: it tells where she came to. kept: what of it is talk, and goes into that of the private chat. Returns whether it was only shown.
  async function remark({ english, korean, japanese, shown, alarm, greeting, kept }, must = false) {
    const heard = () => aloud() || (voiceThere && !!chat), free = () => !heard() || (voice && ["ready", "listening"].includes(doing()));
    if (!free() && !must) return;
    const id = focus(), last = id && (await app.messages({ id, server: hersServer }, TALK_MESSAGES)).find((m) => !m.user && m.text.trim()), reply = last ? last.text : IN[lately] || "";
    if (last) wasIn(theirs(reply));
    const says = { English: english, Korean: korean, Japanese: japanese || english }, own = says[theirs(reply)], text = says[languageOf(reply)];
    const caption = shown || (voiceModels.translate && reply && own !== text ? own : "");
    const red = alarm ? { alarm: true } : {};
    if (kept) avatarSend({ type: "chat_said", text: kept[theirs(reply)] || kept.English });
    if (!heard()) return !!avatarSend({ type: "caption", text: shown || own, silent: true, ...red });
    if (must) {
      if (greeting) {
        // Where she is now goes before all else: what she is about to say is dropped for it, an older one of these too. What she says goes on until it is ready: the voice cuts it off then.
        passOver();
        greets = true;
      }
      send({ do: "read", text, note: true, ...(greeting ? { firm: true } : {}), ...(caption ? { caption } : {}), ...red });
    } else if (free()) send({ do: "remark", text, ...(caption ? { caption } : {}), ...red });
  }

  async function sessionNow(withText) {
    const at = { id: hers, server: hersServer };
    if (!at.id) return null;
    const info = await app.session(at);
    if (!info) return null;
    const now = { ...at, title: (info.title || "").replace(/["\n]/g, " "), model: info.model, running: !!avatarDoing(), text: "", asked: "", answered: false };
    if (!withText) return now;
    // Only what was asked last and the last reply: with 16000 letters of all that was said, each word of the private chat was asked with 25000. The newest comes first.
    const list = await app.messages(at, TALK_MESSAGES), reply = list.findIndex((m) => !m.user && m.text.trim()), asked = list.findIndex((m) => m.user && m.text.trim());
    now.text = reply < 0 ? "" : list[reply].text.trim();
    now.asked = asked < 0 ? "" : list[asked].text.trim();
    now.answered = reply >= 0 && reply < asked;
    return now;
  }

  async function talkAbout(now) {
    now ||= await sessionNow(false);
    avatarSend({ type: "chat_about", title: now ? now.title : "", icons: now ? app.icons : [] });
  }

  async function tellOwn() {
    const now = await sessionNow(false), own = (now && now.model) || (await app.own());
    avatarSend({ type: "session_model", model: own ? `${own.providerID}/${own.id}` : "" });
  }

  function herSync() {
    const [text, colour] = looks(doing(), true) || looks("talk", true);
    avatarSend({ type: "chat_voice", talk: !!(chat && chat.her), text, colour, there: voiceThere });
  }

  function ensureVoiceOn() {
    if (on) return;
    if (reading) {
      passOver();
      stopRead();
    }
    on = true;
    avatarSend({ type: "voice_language", value: voiceModels.mode });
    tellVoice();
  }

  function talkHer() {
    if (!voiceThere) return;
    const here = !!(chat && chat.her);
    if (!here) ensureVoiceOn();
    talkAt(here, on && reading && reading.her ? reading : null, { her: true, id: "her", message: "", text: "", waiting: false });
  }

  // held: what she reads there now. In voice mode she says it to the end, whether Talk begins or ends.
  function talkAt(here, held, fresh) {
    if (here) {
      arriving = null;
      onWay = false;
      if (greets) leaveOff();
    }
    if (here && on) {
      type("");
      reading = Object.assign(chat, { waiting: 0 });
      chat = null;
      send({ do: "deaf" });
      redraw();
      avatarSync();
      return;
    }
    if (chat) stopTalk();
    if (reading && !held) stopRead();
    if (here) return rest();
    chat = held ? Object.assign(held, { waiting: 0 }) : fresh;
    reading = null;
    state = sound;
    send({ do: "talk" });
    send(taking());
    redraw();
    avatarSync();
  }

  async function talkReply({ id, text, history }) {
    const spoken = aloud() && !!(chat || reading)?.her;
    const at = round;
    let got = {}, wrong;
    if (spoken) answers++;
    chatting++;
    avatarSync();
    try {
      const now = await sessionNow(true);
      if (now) talkAbout(now);
      let voiced;
      do {
        voiced = JSON.stringify(voiceModels);
        got = await line(talkPrompt(text, history || [], now, spoken), now || { server: hersServer, model: null });
      } while (spoken && voiced !== JSON.stringify(voiceModels));
      if (!got.written) wrong = got.error;
    } catch (err) {
      wrong = String((err && err.message) || err);
    }
    if (spoken && at === round) answers--;
    chatting--;
    const where = reading || chat;
    const now = spoken && at === round && where && where.her;
    avatarSend(got.written ? { type: "chat", id, text: got.written, voiced: !!(now && got.spoken) } : { type: "chat", id, error: wrong || "No answer" });
    if (!got.written) avatarSend({ type: "wrong", text: wrong || "No answer" });
    if (!now) return avatarSync();
    if (chat) chat.waiting = false;
    if (got.spoken) send(readFor(got));
    else if (chat) send({ do: "done" });
    avatarSync();
  }

  const prompts = new Map(); // at the model of another app: LucyAvatarLive asks it
  let prompted = 0;
  const askElsewhere = (prompt) => new Promise((resolve) => {
    const id = ++prompted, late = setTimeout(() => done({ text: "", error: "No answer in time" }), 130000);
    const done = (got) => { clearTimeout(late); prompts.delete(id); resolve(got); };
    prompts.set(id, done);
    if (!avatarSend({ type: "write", id, prompt })) done({ text: "", error: "LucyAvatarLive is not open" });
  });

  let fell = "", retry = 0; // why the model picked gave way; when it is asked again
  async function ask(prompt, at) {
    const usual = () => app.words(prompt, at, { ...pick, model: null });
    if (!pick.model || Date.now() < retry) return usual();
    const mine = pick; // another may be picked before this one answers
    const got = await (pick.app !== app.family ? askElsewhere(prompt) : app.words(prompt, at, pick)).catch((err) => ({ text: "", error: String((err && err.message) || err) }));
    if (got.text.trim()) {
      if (fell && mine === pick) avatarSend({ type: "fell", text: (fell = "") });
      return got;
    }
    const other = await usual();
    if (!other.text.trim() || mine !== pick) return other.text.trim() ? other : got;
    retry = Date.now() + RETRY;
    const first = !fell;
    avatarSend({ type: "fell", text: (fell = got.error || "No answer") });
    // Before the answer: she says it first. Only shown, the answer's bubble would take its place at once.
    if (first && (await remark({ ...FELL[app.alone ? 1 : 0], alarm: true }, true).catch(() => false))) await new Promise((go) => setTimeout(go, SHOWN));
    return other;
  }
  const line = (ready, at) => write(ready, (prompt) => ask(prompt, at));

  function readFor({ written, spoken, lang }, note = false) {
    const caption = voiceModels.translate && !isIn(written, lang) ? written : "";
    return { do: "read", text: spoken, ...(caption ? { caption } : {}), ...(note ? { note: true } : {}) };
  }

  // ---- Her voice -------------------------------------------------------------
  function tellVoice() {
    if (!voice) return;
    tell({ do: "speed", value: speed });
    tell({ do: "pause", value: pause || 3 }); // sent by hand, a sentence still ends somewhere
    tell({ do: "volume", value: volume });
    tell({ do: "models", mode: voiceModels.mode === "adaptive" && voiceModels.tone ? "adaptive-ja" : voiceModels.mode });
  }

  const early = []; // before her window is there
  const toVoice = (message) => { if (!avatarSend(message)) early.push(message); };
  const tell = (command) => toVoice({ type: "voice", say: command });
  const trace = (word) => { if (voice) tell({ do: "trace", word }); }; // into the log of the voice, beside what it heard

  function start() {
    state = sound = "loading";
    voice = true;
    yields = false;
    toVoice({ type: "voice_start", script: START });
    tellVoice();
  }

  // It ended, or another app has it now.
  function voiceOver() {
    inBoxStill = false;
    voice = false;
    chat = reading = null;
    unsaid = late = 0;
    greets = false;
    state = sound = "ready";
    redraw();
    avatarSync();
  }

  function endVoice() {
    if (chat) stopTalk();
    if (reading) stopRead();
    if (!voice) return;
    tell({ do: "leave" });
    voice = false;
    unsaid = late = 0;
    greets = false;
    state = sound = "ready";
    avatarSync();
  }

  function send(command) {
    if (!voice) start();
    if (command.do === "read") {
      unsaid++;
      noted = !!command.note;
    }
    else if (!["done", "talk", "deaf", "turns", "drop", "remark", "pass", "due"].includes(command.do)) unsaid = late = 0;
    tell(command);
  }

  function receive(message) {
    if (message.lip !== undefined) {
      if (state === "speaking" || state === "remark") avatarSend({ type: "lip", level: message.lip, wide: message.wide, round: message.round });
      return;
    }
    if (message.hearing !== undefined || message.said) hereNow();
    if (message.hearing !== undefined) {
      avatarSend({ type: "hearing", text: message.hearing });
      if (chat && chat.her) avatarSend({ type: "chat_hearing", text: message.hearing });
      else type(message.hearing);
      return;
    }
    if (message.caption !== undefined) {
      avatarSend({ type: "caption", text: message.caption, ...(message.alarm ? { alarm: true } : {}) });
      return;
    }
    if (message.begun) {
      const old = late > 0; // a line that was left out: the one about her place is still to come
      if (old) late--;
      else unsaid = Math.max(0, unsaid - 1);
      avatarSync(); // before greets: that she speaks is told right after this
      if (!old) greets = false;
      return;
    }
    if (message.cut) { // what was to be heard before the line about her place is not said any more
      late = 0;
      avatarSync();
      return;
    }
    if (message.yields !== undefined) {
      yields = message.yields;
      avatarSync();
      return;
    }
    if (message.broke) {
      greets = false;
      unsaid = late = 0;
      state = sound = "listening";
      avatarSync();
      return;
    }
    if (message.status) {
      sound = message.status;
      state = inBoxStill && sound === "listening" ? "typed" : sound;
    } else if (message.warning) {
      fail(message.warning);
      type("");
    } else if (message.error) {
      fail(message.error);
      type("");
      chat = null;
      inBoxStill = false;
      rest(); // she reads on
    } else if (message.said && chat) {
      say(message.said);
    } else if (message.said) {
      trace("dropped: Talk is off here");
    }
    if (chat || reading) redraw();
    else herSync();
    avatarSync();
  }

  // ---- What was said, on its way to the session ------------------------------
  function hereNow() {
    if (!chat || chat.her || chat.id === DRAFT || hers || !app.box()) return;
    Object.assign(chat, { id: DRAFT, server: undefined, message: "", text: "", asked: null, waiting: 0, replied: false });
    app.forget();
  }

  function type(text) {
    if (chat && chat.id === (onScreen || DRAFT)) app.type(text);
  }

  function say(text) {
    const now = chat;
    if (now.her && !pause) { // it waits in the box of the chat, whose window opens for it
      avatarSend({ type: "chat_heard", text, keep: true });
      inBoxStill = true;
      settle("typed");
      redraw();
      return avatarSync();
    }
    if (now.her) {
      now.waiting = true;
      settle("working");
      redraw();
      avatarSync();
      avatarSend({ type: "chat_heard", text });
      return;
    }
    passOver();
    inBoxStill = false;
    const merges = now.waiting > 0 && app.merges();
    now.waiting = (now.waiting || 0) + 1;
    now.replied = false;
    if (now.id === DRAFT) now.known = app.known();
    // Returns whether Talk is still there.
    const taken = () => {
      if (merges) now.waiting--;
      return chat === now;
    };
    // It waits in the box after all. asked: whether a reply to it is due once the user sends it
    const back = (keep, { asked = false, error } = {}) => {
      if (!asked) now.waiting = Math.max(0, now.waiting - 1);
      if (error) {
        fail(error);
        if (voice) send({ do: "done" });
      }
      if (chat === now) inBox(now.id, keep);
    };
    app.send(now, text, taken, back, !pause);
  }

  function inBox(id, keep) {
    if (!chat || chat.id !== id) return;
    keep();
    inBoxStill = true;
    settle("typed");
    redraw();
    avatarSync();
  }

  function outOfBox() {
    inBoxStill = false;
    if (state !== "typed") return;
    settle(sound);
    redraw();
    avatarSync();
  }

  // early: before the sentence was over, so it is not sent again. Returns whether Talk was on.
  function sentByHand(early) {
    if (!chat || chat.her) return false;
    if (chat.id !== DRAFT || !chat.waiting) chat.waiting = (chat.waiting || 0) + 1;
    chat.replied = false;
    if (early) send({ do: "drop" });
    outOfBox();
    return true;
  }

  // ---- What she reads aloud --------------------------------------------------
  // Without voice mode Talk answers only what was said to it.
  const unasked = () => chat && !chat.waiting && !on;
  const heardAt = (id) => { const where = chat || reading; return where && where.id === id && !unasked() && (chat || avatar.front) ? where : null; };

  function writes(id, message, delta) {
    const where = heardAt(id);
    if (!where) return;
    if (where.message !== message) where.text = "";
    where.message = message;
    where.text += delta;
  }

  // A text before a tool is a note, the last one the reply. What comes next tells which; over SSH that may take a while.
  // Its words are written meanwhile, but not said before it is known to be a note.
  let over = null;
  function wrote(id, message) {
    const where = heardAt(id);
    if (!where || where.message !== message) return;
    forgo();
    const mine = (over = { where, text: where.text });
    mine.timer = setTimeout(() => {
      if (heardAt(id) === where && mine.text.trim()) speakNote(where, mine.text, mine);
    }, AHEAD);
  }

  // Leaves out a text that is no note.
  function forgo() {
    if (!over) return;
    clearTimeout(over.timer);
    over.leave?.();
    over = null;
  }

  // message: of the text that begins, if it is one
  function goesOn(id, message) {
    const here = chat || reading;
    if (message && here && here.id === id) here.from = message;
    if (!over || over.where.id !== id) return;
    const { where, text, sure } = over;
    if ((chat || reading) !== where || !text.trim() || !where.text.startsWith(text)) return forgo();
    clearTimeout(over.timer);
    over = null;
    where.text = where.text.slice(text.length);
    if (sure) sure();
    else speakNote(where, text);
  }

  // Background work may go on for long. how: "stop" or "tool-calls", or it is not read
  function stepEnds(id, message, how) {
    if (how === "tool-calls") goesOn(id);
    const where = heardAt(id);
    if (!where) return;
    forgo();
    if (!["stop", "tool-calls"].includes(how) || where.message !== message || !where.text.trim()) return;
    const { text } = where;
    where.text = "";
    if (how === "tool-calls") {
      speakNote(where, text);
      return;
    }
    if (chat) {
      chat.waiting = Math.max(0, chat.waiting - 1);
      chat.replied = true;
    }
    speakPoint(where, where.from === message ? text : whole(where, message, text));
  }

  function turnBegins(id) {
    works(id, "thinking");
    if (over?.where.id === id) forgo();
    const where = heardAt(id);
    if (where) Object.assign(where, { text: "", asked: null });
  }

  function turnEnds(id, well) {
    avatar.sessions.delete(id);
    if (over?.where.id === id) forgo();
    app.run(avatarCheck);
    avatarSync();
    const where = heardAt(id);
    if (!where) return;
    if (chat) {
      if (!chat.replied) chat.waiting = Math.max(0, chat.waiting - 1);
      chat.replied = false;
    }
    if (well && where.text.trim()) speakPoint(where, where.text);
    else if (chat) send({ do: "done" });
  }

  const notes = new Set();
  let turn = Promise.resolve();
  let waiting = 0; // texts whose words are not there yet
  let answers = 0; // the same in the private chat, where the answer itself is what she says
  let chatting = 0; // answers of the private chat that are being written, said aloud or not
  let replies = 0;
  let unsaid = 0;
  let late = 0; // left out, but her voice has yet to tell
  let noted = false; // whether the last text her voice got is a note
  let round = 0; // what was asked for before a stop is not said
  const silent = () => !chat && !aloud();
  const manner = () => JSON.stringify([voiceModels, silent()]);
  const toSay = (got) => (silent() ? got.written : got.spoken);
  const tellThem = (got, note) => (silent() ? avatarSend({ type: "caption", text: got.written, silent: true }) : send(readFor(got, note)));

  // prompt: makes it; once more if the voice is changed before she says it
  // early: a text that may be no note. It gets sure(), to say it, and leave(), to leave it out
  function inTurn(where, prompt, say, reply = false, early = null) {
    const before = turn;
    let done;
    turn = new Promise((resolve) => (done = resolve));
    waiting++;
    if (reply) replies++;
    avatarSync();
    const mine = { left: false }, at = round, earlier = [...notes];
    const left = new Promise((resolve) => (mine.leave = () => { mine.left = true; notes.delete(mine); resolve(); }));
    const known = early && new Promise((resolve) => Object.assign(early, { sure: resolve, leave: mine.leave }));
    if (!reply) notes.add(mine);
    else {
      for (const note of earlier) note.leave();
      if (noted && unsaid > 0) send({ do: "due" });
    }
    app.run(async () => {
      try {
        let there = false;
        const words = (ready) => line(ready, where.her ? { id: hers, server: hersServer } : { id: where.id, server: where.server });
        let voiced;
        const ask = () => {
          voiced = manner();
          return Promise.resolve().then(prompt).then(words).catch((err) => ({ written: "", spoken: "", error: String((err && err.message) || err) }));
        };
        const asked = ask().then((res) => {
          there = true;
          if (toSay(res) && !mine.left) for (const note of earlier) note.leave();
          return res;
        });
        if (!reply) setTimeout(() => there || mine.leave(), NOTE_WAIT);
        await before;
        let got = await Promise.race([asked, left]);
        await Promise.race([known, left]);
        while (!mine.left && at === round && voiced !== manner()) got = await Promise.race([ask(), left]);
        if (!mine.left && at === round && (chat || reading) === where) say(got);
      } finally {
        notes.delete(mine);
        if (at === round) waiting--;
        if (reply && at === round) replies--;
        done();
        avatarSync();
      }
    });
  }

  // What waits to be said is not said.
  function passOver() {
    greets = false;
    round++;
    late += unsaid;
    replies = waiting = answers = unsaid = 0;
    for (const note of [...notes]) note.leave();
  }

  // The user wrote something new: she ends her sentence and leaves out the rest.
  function moveOn(id) {
    const held = chat || reading;
    if (held && held.id === id) leaveOff();
  }

  function leaveOff() {
    passOver();
    if (voice) send({ do: "pass" });
    avatarSync();
  }

  // Only what she says now; the next reply is read again.
  function stopSaying() {
    if (!["writing", "voicing", "speaking"].includes(doing())) return;
    passOver();
    if (voice) send({ do: "stop" });
    state = chat ? "listening" : "ready";
    redraw();
    avatarSync();
  }

  // Who comes in the middle of a reply has only its end.
  async function whole(where, id, end) {
    const found = (await app.messages(where, TALK_MESSAGES)).find((message) => message.id === id);
    return (found && found.text.trim()) || end;
  }

  // What the user wrote last. A long turn may have pushed it out of the messages read; the notes before it knew.
  // where.wrote: what the session wrote since, the oldest first.
  function lastAsked(where) {
    const before = where.asked;
    return (where.asked = app.messages(where, TALK_MESSAGES).then((list) => {
      const at = list.findIndex((message) => message.user && message.text.trim());
      where.wrote = list.slice(0, at < 0 ? list.length : at).map((message) => message.text.trim()).filter(Boolean).reverse();
      return (at < 0 ? "" : list[at].text.trim()) || before || "";
    }).catch(() => before || ""));
  }

  function speakPoint(where, reply) {
    const most = replies > 0 || unsaid > (noted ? 1 : 0) ? 12 : 60;
    inTurn(where, () => Promise.all([reply, lastAsked(where)]).then(([text, asked]) => {
      wasIn(theirs(text, asked));
      const earlier = where.wrote || [], last = earlier.length - 1;
      return spokenPrompt(text, asked, most, false, silent(), last >= 0 && earlier[last].endsWith(text.trim()) ? earlier.slice(0, last) : earlier); // the last of them is the reply itself
    }), (got) => {
      if (toSay(got)) {
        tellThem(got);
        return;
      }
      if (chat) send({ do: "done" });
      fail(got.error);
    }, true);
  }

  function speakNote(where, text, early) {
    const most = waiting + unsaid > 1 ? 8 : 25;
    inTurn(where, () => (where.asked || lastAsked(where)).then((asked) => spokenPrompt(text, asked, most, true, silent())), (got) => {
      if (toSay(got)) tellThem(got, true);
    }, false, early);
  }

  // ---- Where Talk and reading are --------------------------------------------
  function stopTalk() {
    inBoxStill = false;
    type("");
    chat = null;
    redraw();
    if (voice) send({ do: "quiet" });
    avatarSync();
  }

  function stopRead() {
    reading = null;
    redraw();
    if (voice) send({ do: "stop" });
    avatarSync();
  }

  function voiceFollows() {
    const held = chat || reading;
    if (!held) return;
    const to = avatar.inChat ? { her: true, id: "her", server: undefined } : hers ? { her: false, id: hers, server: hersServer }
      : held.her || (!held.waiting && (!chat || app.box())) ? { her: false, id: DRAFT, server: undefined } : null; // a reply that is due is still read
    if (!to || held.id === to.id) return;
    forgo();
    // The draft that was sent.
    const sent = held.id === DRAFT && held.waiting && !to.her && !held.known?.has(to.id), left = held.waiting && !sent;
    Object.assign(held, to, { message: "", text: "", asked: null, waiting: sent ? 1 : 0, replied: false });
    app.forget();
    if (chat) send(taking());
    inBoxStill = false;
    if (left || state === "typed") settle(sound);
    if (left && voice) send({ do: "done" });
    redraw();
    avatarSync();
  }

  const onAt = (held, id) => !!held && (held.id === id || (id === DRAFT && !held.her && !hers));

  function toggleTalk(id, server) {
    const here = onAt(chat, id);
    if (!here) ensureVoiceOn();
    talkAt(here, on && onAt(reading, id) ? reading : null, { id, server, message: "", text: "", waiting: false });
  }

  function pressTalk() {
    if (!voiceThere) fail("Talk needs the voice: see Status in LucyAvatarLive");
    else if (avatar.inChat) talkHer();
    else toggleTalk(hers || DRAFT, hers ? hersServer : undefined);
  }

  function readHere() {
    if (chat || (reading && (voice || !aloud())) || !avatar.front || !avatar.visible) return;
    reading ||= { ...(avatar.inChat ? { her: true, id: "her", waiting: false } : { id: hers || DRAFT, server: hers ? hersServer : undefined }), message: "", text: "" };
    if (voice) state = sound;
    else if (aloud()) start();
    redraw();
    avatarSync();
  }

  // After Talk.
  function rest() {
    if (!on) endVoice();
    readHere();
  }

  // id: of the session that is on screen now, or null. She does not go along: only the new session she is with gets its id here.
  function goTo(id, server) {
    onScreen = id;
    onServer = server;
    if (app.oneSession || (!hers && (before ? id && !before.has(id) : avatar.front))) pin(id, server); // or she has none yet
  }

  let watch;
  function end() {
    clearInterval(watch);
    noCall();
    if (chat && voice) tell({ do: "quits" });
    endVoice();
    avatar.helper?.(null);
    avatar.helper = null;
  }

  function begin() {
    try {
      app.spawn(HAS_VOICE, (text) => {
        if (!/voice/.test(text)) return;
        voiceThere = true;
        redraw();
        herSync();
        readHere();
      }, () => {});
    } catch {}
    avatarSpawn();
    watch = setInterval(() => {
      if (!avatar.helper) avatarSpawn();
      app.run(avatarCheck);
    }, 5000);
  }

  return {
    begin, end, goTo, toggle: avatarToggle, showOrder,
    isHere: () => avatar.front && avatar.visible,
    renamed: () => setTimeout(avatarSync, 100), // the app knows it by then
    talksTo: (id) => onAt(chat, id), toggleTalk,
    // what a session does
    works, wentWrong, kindOf, jobBegins, jobEnds, turnBegins, turnEnds,
    // what it writes
    writes, wrote, goesOn, stepEnds, moveOn,
    // what the user said and has in the box
    talksAt: (at) => chat === at && at.id === (onScreen || DRAFT), type, inBox, sentByHand, outOfBox, trace,
  };
}

module.exports = { lucy, DRAFT };
