export type Line = readonly [english: string, chinese: string]
export type Leg = 0 | 1 | 2 | 3
type Dispatch = {
  location: Line
  to: Line
  message: Line
  sender: Line
  instruction: Line
  discovery: Line
  destination: Line
  stamp: Line
  memory: Line
}

// The small found stories are also selectable endings on the player's postcard.
export const letters: readonly [Dispatch, Dispatch, Dispatch, Dispatch] = [
  {
    location: ['The filling hall', '充气大厅'],
    to: ['Dear Clockkeeper,', '致守钟人'],
    message: [
      'For forty years I’ve sung the same song at the spring fair. I start at the first stroke of eleven. My last note always falls on the noon bell.\n\nToday the bell rang a whole line early. Would you look inside your clock?',
      '四十年来，每逢春日集市，我都唱同一首歌。十一点的第一声钟响，我开口唱。正午的钟声响起时，我刚好唱完最后一个音。\n\n今天，钟提前整整一句就响了。能请你看看钟里出了什么问题吗？',
    ],
    sender: ['Mara, the singer', '歌手 玛拉'],
    instruction: [
      'I’m Pip, Mara’s swallow. Everyone in our glass city is made of metal and runs on compressed air. Fill my lung so we can fly.',
      '我是玛拉的小燕子皮普。玻璃城里的居民都由金属制成，靠压缩空气活动。先帮我把肺充满吧。',
    ],
    discovery: [
      'The air comes from a reservoir deep beneath the city. Packed tight in my lung, it pushes its way out through my wing joints. That’s how I fly.',
      '空气来自城下深处的储气层。挤在我肺里的空气顺着翅膀的关节往外冲，我就这样飞了起来。',
    ],
    destination: ['Clock tower', '钟楼'],
    stamp: ['A borrowed breath', '借来的一口气'],
    memory: [
      'At the filling hall, strangers would lend each other a spare lung. Sometimes they stayed to talk so long that they both had to queue again.',
      '在充气大厅，素不相识的人会把备用肺借给对方。有时他们一聊就聊得太久，两个人只好重新去排队。',
    ],
  },
  {
    location: ['The clock tower', '钟楼'],
    to: ['Dear Anatomist,', '致解剖学家'],
    message: [
      'I’ve heard from three schools, a baker and now a singer. Everyone says my bells are early. Even I have trouble keeping up.\n\nI asked Pip to find a second clock that ticks exactly like mine. Have a look at the date on its seal.',
      '三所学校、一位面包师，还有刚刚来信的歌手，都说我敲钟早了。连我自己也快跟不上钟了。\n\n我请皮普找一座走得和我的钟一样快的钟。请留意它封条上的日期。',
    ],
    sender: ['Senn, keeper of the bell', '守钟人 森'],
    instruction: [
      'The tower clock is on the left. Try the three other clocks on the right. Find the one whose pendulum stays in step.',
      '左边是钟楼的大钟。在右边换上三座钟试试，找出钟摆始终同步的那一座。',
    ],
    discovery: [
      'A perfect match. The seal is a hundred years old. No one has touched that clock in a century. Gravity drives both pendulums. What if it’s us who are slowing down?',
      '完全同步。这张封条已有一百年了，整整一个世纪没人碰过这座钟。两个钟摆都靠重力摆动。有没有可能，变慢的是我们？',
    ],
    destination: ['Glass laboratory', '玻璃实验室'],
    stamp: ['The bell rope', '钟绳'],
    memory: [
      'The keeper tied a knot in the bell rope for each apprentice. The lowest knot was mine. I used to hang from it with both feet.',
      '守钟人为每个学徒在钟绳上打了一个结。最底下那个是给我的。我常常用两只脚倒挂在上面。',
    ],
  },
  {
    location: ['The glass laboratory', '玻璃实验室'],
    to: ['Dear Engineer,', '致工程师'],
    message: [
      'I fixed my face to a chair, opened the back of my head and arranged a row of mirrors. For the first time, I watched myself think.\n\nInside my head, thousands of tiny gold leaves tremble in a current of air. I’ve sent you three to try.',
      '我把脸固定在椅子上，打开后脑的外壳，架起一排镜子。我生平第一次亲眼看见自己思考。\n\n我的脑中，成千上万片金箔在气流中颤动。随信捎去三片，供你一试。',
    ],
    sender: ['Iri, the anatomist', '解剖学家 伊里'],
    instruction: [
      'Tip all three leaves flat to let the air through. Each leaf turns its immediate neighbours too.',
      '把三片金箔都转到水平，让空气通过。每转动一片，紧挨着它的金箔也会跟着转动。',
    ],
    discovery: [
      'One leaf steers the air towards the next. A thought is the path the air takes. Slow the current and a thought takes longer. So does a song.',
      '一片金箔把气流引向下一片。空气走过的路径就是一个念头。气流慢了，想一件事便要更久。唱一首歌也是一样。',
    ],
    destination: ['Reservoir', '储气站'],
    stamp: ['The first word', '第一个词'],
    memory: [
      'When Mara taught me to speak, she tried to make me say her name. My first word was “again”. She had been singing to me.',
      '玛拉教我说话时，想让我念她的名字。我说出的第一个词却是「再来」。那时，她正在唱歌给我听。',
    ],
  },
  {
    location: ['The reservoir', '储气站'],
    to: ['Dear Mara,', '亲爱的玛拉'],
    message: [
      'Our city is sealed under glass. Every breath we let out stays here. Year by year, the air in the streets presses back a little harder. Less air rushes through our lungs and minds.\n\nPip can show you what will happen, long after the two of us are gone.',
      '我们的城市密封在玻璃穹顶下。我们呼出的每一口气都留在这里。年复一年，街上的气压渐渐升高，流过我们肺部和大脑的空气也就越来越少。\n\n等到你我都已不在，又会怎样？让皮普演示给你看吧。',
    ],
    sender: ['Oren, reservoir engineer', '储气站工程师 奥伦'],
    instruction: [
      'Move time forward in this model. Watch the street pressure on the right catch up with the reservoir on the left.',
      '在模型里让时间往前走。看看右边的街道气压如何逐渐追上左边的储气层气压。',
    ],
    discovery: [
      'There’s still air everywhere. But at equal pressure, it has nowhere to rush. One day no wing will lift, no leaf will turn. No one will notice the last bell.',
      '空气仍然无处不在。可气压相等时，它就不再流动。终有一天，翅膀不再扬起，金箔不再翻转。谁也不会察觉最后一声钟响。',
    ],
    destination: ['Mara’s balcony', '玛拉的阳台'],
    stamp: ['The night shift', '夜班'],
    memory: [
      'At dusk the engineers played flutes made of spare pipe. From high up, I could see lights coming on one by one as the tune passed beneath the windows.',
      '黄昏时，工程师们吹起用剩下的管子做成的笛子。我从高处望去，看见笛声飘过一扇扇窗，灯也一盏盏亮了起来。',
    ],
  },
]
export const song: Line = [
  'Our clocks kept perfect time. We were the ones slowing down. At the next fair I waited for Mara to finish her song before I rang the bell. For one beautiful day, noon came a little late.',
  '钟走得分毫不差。变慢的是我们。第二年集市上，我等玛拉唱完歌才敲钟。那是多么美好的一天，连正午都来晚了一点。',
]
export const chorus: Line = [
  'Our clocks kept perfect time. We were the ones slowing down. I rang the noon bell in the middle of Mara’s song. A hundred voices joined in. That was how we learnt to sing together.',
  '钟走得分毫不差。变慢的是我们。玛拉还在唱，我就敲响了正午的钟。一百个声音跟着唱了起来。我们就这样学会了合唱。',
]
export const scenes = ['dawn', 'clock', 'mind', 'reservoir', 'night'] as const
export type Scene = (typeof scenes)[number]
export const serials = ['I', 'II', 'III', 'IV'] as const
