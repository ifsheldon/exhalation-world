import type { Language } from '../lib/site'

export const labels = {
  en: {
    heading: 'Exhalation',
    home: 'Choose a story',
    workshop: 'Play The Fourth Note',
    credit: 'After ',
    author: 'Ted Chiang',
    nav: 'Camera views',
    full: 'Full size',
    open: 'Open full-resolution image',
    prev: 'Previous view',
    next: 'Next view',
    toggle: 'EN',
    switchTo: 'Switch to English (L)',
  },
  'zh-Hans': {
    heading: '呼吸',
    home: '选择故事',
    workshop: '进入《第四个音》',
    credit: '灵感源自',
    author: '特德·姜',
    nav: '选择视角',
    full: '查看原图',
    open: '打开原尺寸图片',
    prev: '上一张',
    next: '下一张',
    toggle: '中文',
    switchTo: '切换到简体中文（L）',
  },
} as const

type Caption = readonly [title: string, description: string]
type Plate = { image: string } & Record<Language, Caption>

export const plates = [
  {
    image: 'Portrait',
    en: [
      'The anatomist',
      'The scientist looks into the eyepieces. Six sections of his memory hang above him, still connected to the open head by slender air lines.',
    ],
    'zh-Hans': [
      '解剖学家',
      '解剖学家正透过目镜观察。六个记忆组件悬在他头顶，仍由一根根细气管连着敞开的颅腔。',
    ],
  },
  {
    image: 'Workshop',
    en: [
      'Six days of air',
      'Twelve aluminium lungs feed a common manifold under the bench. The two black hoses carry the air into his chest.',
    ],
    'zh-Hans': [
      '够用六天的空气',
      '工作台下，十二只铝制的肺接在同一根总管上。空气沿两根黑色软管流进他的胸腔。',
    ],
  },
  {
    image: 'Cognition',
    en: [
      'The cognition engine',
      'Between the tips of the forceps, copper tubes feed the folded banks of gold leaf. Every vane has its own angle.',
    ],
    'zh-Hans': ['思维引擎', '镊尖之间，铜管把空气送进层层折叠的金箔阵列。每一片金箔倾斜的角度都不一样。'],
  },
  {
    image: 'Hands',
    en: [
      'Remote hands',
      'His fingertips rest on a bank of levers. The rods beneath the table carry each small movement to the instruments behind his head.',
    ],
    'zh-Hans': [
      '延伸的双手',
      '他的指尖搭在一排操纵杆上。手指每动一下，桌下的连杆就把这细微的动作传给脑后的仪器。',
    ],
  },
  {
    image: 'Inspection',
    en: [
      'The inspection',
      'A clamp holds the faceplate steady. With the upper and side plates removed, the microscope can approach the exposed engine from behind.',
    ],
    'zh-Hans': [
      '自我检查',
      '夹具稳稳地固定着面甲。头顶和两侧的护板已经卸下，显微镜便能从后方靠近裸露的思维引擎。',
    ],
  },
  {
    image: 'Profile',
    en: [
      'Optical path',
      'Follow the rails from the eyepieces up over his head and down the far side. Four prisms turn his gaze back toward himself.',
    ],
    'zh-Hans': [
      '光路',
      '从目镜出发，沿支架向上，越过头顶，再向下抵达脑后。四块棱镜让他的视线转了个弯，落回自己身上。',
    ],
  },
  {
    image: 'Microscope',
    en: [
      'Through the microscope',
      'From the left objective, the lattice fills the field of view. Each thin gold flap hangs from a wire, held at an angle by the passing air.',
    ],
    'zh-Hans': [
      '显微镜下',
      '透过左侧物镜望去，整个视野都被网格占满。每片金箔都悬在一根细丝上，流过的空气使它保持一定的倾角。',
    ],
  },
] as const satisfies readonly Plate[]

export function imageAlt(index: number, language: Language) {
  const [title, description] = plates[index][language]
  return title + (language === 'en' ? '. ' : '。') + description
}

export const number = (n: number) => n.toString().padStart(2, '0')
