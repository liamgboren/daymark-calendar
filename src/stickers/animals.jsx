import React from 'react'
import { ink, cream, pink, gold, red, green, blue, mint, mirror, face } from './drawing'

const caramel = '#e09a58',
  cocoa = '#ae704f',
  grey = '#a4acbf',
  charcoal = '#514857',
  snow = '#fffdfa'
const roundEar = (color, inside = pink, r = 15) =>
  mirror(
    <>
      <circle cx="24" cy="29" r={r} fill={color} />
      <circle cx="24" cy="29" r={r * 0.56} fill={inside} stroke="none" />
    </>,
  )
const points = (color, inner = pink) =>
  mirror(
    <>
      <path fill={color} d="M14 44Q11 7 19 11L42 29Z" />
      <path d="M21 37L20 21L32 31" fill={inner} stroke="none" />
    </>,
  )
const bib = (
  <path fill={cream} stroke="none" d="M14 57Q38 55 50 39Q62 55 86 57L86 59Q86 83 50 83T14 59Z" />
)
const whiskers = mirror(<path d="M21 60L6 57M22 67L9 71" />)
const stripes = <path fill={ink} stroke="none" d="M33 30l6 -2 3 12ZM45 27h10l-5 16ZM61 28l6 2 -9 10Z" />
const snout = (
  <>
    <ellipse cx="50" cy="63" rx="15" ry="12" fill={cream} stroke="none" />
    <path d="M46 57h8l-4 4Z" fill={ink} />
  </>
)
function head(color, ears, detail, mood = 'cat', front, eyesY = 55) {
  return (
    <>
      {ears}
      <path fill={color} d="M12 59C12 39 27 25 50 25S88 39 88 59Q88 85 50 85T12 59Z" />
      {detail}
      {face(eyesY, 1.12, mood)}
      {front}
    </>
  )
}
function bird(color, detail, beak = gold, mood = 'smile') {
  return (
    <>
      <path fill={color} d="M13 61C13 38 25 19 50 19S87 38 87 61Q87 86 50 86T13 61Z" />
      {detail}
      {face(52, 1.14, mood)}
      <path fill={beak} d="M40 60Q50 50 60 60Q50 73 40 60Z" />
    </>
  )
}

export const animals = [
  [
    'tabby',
    '橘子猫',
    '🐈',
    head('#ffb351', points('#ffb351'), stripes, 'cat', whiskers),
    '橘猫 小猫 猫咪',
  ],
  [
    'bunny',
    '棉花兔',
    '🐇',
    head(
      snow,
      mirror(
        <>
          <path fill={snow} d="M25 38C-4 0 32 -10 40 30" />
          <path d="M28 31L22 15" stroke={pink} strokeWidth="7" />
        </>,
      ),
      null,
      'smile',
    ),
    '兔子 小白兔',
  ],
  [
    'panda',
    '竹林熊猫',
    '🐼',
    head(
      snow,
      roundEar(charcoal, charcoal),
      mirror(<ellipse transform="rotate(32 33 54)" cx="33" cy="54" rx="10" ry="13" fill="#8b7a86" />),
      'happy',
    ),
    '大熊猫',
  ],
  [
    'shiba',
    '蜂蜜柴犬',
    '🐕',
    head(
      caramel,
      points(caramel),
      <>
        {bib}
        {mirror(<path stroke={cream} strokeWidth="5" d="M28 43l6 -2" />)}
      </>,
    ),
    '小狗 狗狗',
  ],
  ['bear', '可可小熊', '🐻', head(cocoa, roundEar(cocoa, caramel), snout), '棕熊'],
  [
    'penguin',
    '蓝莓企鹅',
    '🐧',
    bird('#5476a1', <path fill={snow} stroke="none" d="M50 45C28 12 3 83 50 83S72 12 50 45" />),
    '小鸟',
  ],
  [
    'fox',
    '红尾狐狸',
    '🦊',
    head(
      '#fa824b',
      points('#fa824b', cream),
      <path d="M14 53Q32 49 50 64Q68 49 86 53C91 94 9 94 14 53" fill={cream} stroke="none" />,
      'sleep',
    ),
    '小狐狸',
  ],
  [
    'frog',
    '荷塘青蛙',
    '🐸',
    <>
      <path
        fill="#94d968"
        d="M12 54Q5 14 34 22Q42 23 45 32H55Q64 13 82 26Q92 35 88 54C105 94 -5 94 12 54Z"
      />
      <ellipse fill={cream} stroke="none" cx="50" cy="68" rx="30" ry="12" />
      {mirror(
        <>
          <circle cx="29" cy="40" r="11" fill={snow} />
          <circle cx="29" cy="40" r="4" fill={ink} />
          <ellipse cx="22" cy="58" rx="7" ry="4" fill={pink} stroke="none" />
        </>,
      )}
      <path d="M39 55Q50 66 61 55" />
    </>,
    '小蛙',
  ],
  [
    'calico',
    '三花猫',
    '🐈',
    head(
      snow,
      points(caramel),
      <>
        <path fill={caramel} stroke="none" d="M15 50Q22 30 45 27Q41 47 15 50" />
        <path fill={charcoal} stroke="none" d="M56 27Q80 29 85 52Q64 47 56 27" />
      </>,
      'sleep',
      whiskers,
    ),
    '猫咪 小猫',
  ],
  [
    'black-cat',
    '小黑猫',
    '🐈',
    head(
      '#706783',
      points('#706783'),
      mirror(<circle cx="34" cy="55" r="8" fill={gold} />),
      'cat',
      whiskers,
    ),
    '猫咪',
  ],
  [
    'tiger',
    '奶糖虎',
    '🐯',
    head(
      '#ffad3d',
      roundEar('#ffad3d', cream, 12),
      <>
        {stripes}
        {snout}
        {mirror(<path d="M14 52l9 3 -9 3M16 64l9 2 -7 4" fill={ink} />)}
      </>,
    ),
    '老虎',
  ],
  [
    'lion',
    '太阳狮子',
    '🦁',
    <>
      <path
        fill="#dd7941"
        d="M33 17Q50 -5 67 17Q94 9 89 39Q105 50 89 65Q93 90 66 85Q50 103 34 85Q6 90 11 65Q-5 50 11 39Q6 9 33 17Z"
      />
      <g transform="translate(10 6) scale(.8)">
        {head(gold, roundEar(gold, caramel, 12), snout, 'happy')}
      </g>
    </>,
  ],
  [
    'puppy',
    '垂耳小狗',
    '🐶',
    head(
      cream,
      null,
      <>
        <ellipse cx="34" cy="52" rx="13" ry="15" fill={caramel} stroke="none" />
        {snout}
      </>,
      'cat',
      mirror(<path d="M28 29C6 6 -3 74 17 62Q26 48 28 29Z" fill={cocoa} />),
    ),
    '狗狗 小狗',
  ],
  [
    'hamster',
    '瓜子仓鼠',
    '🐹',
    head(
      '#ffce91',
      roundEar(caramel, pink, 12),
      mirror(<ellipse cx="31" cy="66" rx="15" ry="11" fill={cream} stroke="none" />),
      'oh',
      <path fill={cream} d="M42 79Q50 61 58 79Q50 95 42 79Z" />,
    ),
    '小老鼠',
  ],
  [
    'koala',
    '桉树考拉',
    '🐨',
    head(
      grey,
      roundEar(grey, cream, 19),
      null,
      'sleep',
      <ellipse cx="50" cy="56" rx="8" ry="11" fill={charcoal} />,
    ),
    '树袋熊',
  ],
  [
    'mouse',
    '芝士小鼠',
    '🐭',
    head(
      '#cfc5d8',
      roundEar('#cfc5d8', pink, 19),
      null,
      'cat',
      <>
        {whiskers}
        <circle cx="50" cy="57" r="4" fill={pink} />
      </>,
    ),
    '老鼠',
  ],
  [
    'pig',
    '桃桃小猪',
    '🐷',
    head(
      '#ffb4bc',
      mirror(<path fill={pink} d="M13 44L9 21Q9 13 36 28Z" />),
      null,
      'happy',
      <>
        <ellipse cx="50" cy="65" rx="15" ry="11" fill={pink} />
        {mirror(<path d="M45 64v3" />)}
      </>,
    ),
    '猪猪',
  ],
  [
    'cow',
    '花斑奶牛',
    '🐮',
    head(
      snow,
      mirror(
        <>
          <path d="M21 39Q-4 38 6 21Q24 19 31 30" fill={charcoal} />
          <path d="M29 32Q20 24 31 11Q33 22 41 27" fill={gold} />
        </>,
      ),
      <path d="M15 51Q24 29 46 27Q47 60 15 51" fill={charcoal} stroke="none" />,
      'smile',
      <>
        <ellipse cx="50" cy="72" rx="23" ry="14" fill="#ffb6b0" />
        {mirror(<path d="M41 70l2 3" />)}
      </>,
      51,
    ),
    '小牛',
  ],
  [
    'lamb',
    '云朵绵羊',
    '🐑',
    head(
      '#ffdbb8',
      mirror(<ellipse cx="17" cy="48" rx="12" ry="9" fill={caramel} />),
      null,
      'smile',
      <path
        fill={cream}
        d="M17 47C-1 46 7 23 20 26Q21 8 39 17Q51 -1 64 17Q81 10 81 27Q100 30 84 48Q74 35 65 43Q58 48 50 41Q40 51 29 42Q22 48 17 47Z"
      />,
      59,
    ),
    '小羊',
  ],
  [
    'deer',
    '梅花鹿',
    '🦌',
    head(
      caramel,
      mirror(
        <>
          <path d="M36 32Q23 23 26 8M29 24L15 16" strokeWidth="6" />
          <path fill={caramel} d="M23 49Q5 50 5 32Q23 30 30 38" />
        </>,
      ),
      <>
        {snout}
        {mirror(<path stroke={cream} strokeWidth="5" d="M39 36h1M29 42h1" />)}
      </>,
    ),
    '小鹿',
  ],
  [
    'otter',
    '河畔水獭',
    '🦦',
    head(
      '#ba815c',
      roundEar(cocoa, caramel, 10),
      <>
        {bib}
        {snout}
      </>,
      'cat',
      whiskers,
    ),
    '小水獭',
  ],
  ['seal', '雪球海豹', '🦭', head('#e1eff2', null, snout, 'sleep', whiskers), '小海豹'],
  [
    'raccoon',
    '面具浣熊',
    '🦝',
    head(
      grey,
      points(grey, charcoal),
      <>
        {mirror(<path d="M14 49Q29 36 48 54Q30 74 14 56Z" fill="#797080" stroke="none" />)}
        {snout}
      </>,
      'cat',
    ),
    '小浣熊',
  ],
  [
    'monkey',
    '香蕉猴子',
    '🐵',
    head(
      cocoa,
      mirror(<circle cx="17" cy="53" r="12" fill="#ffc897" />),
      <path d="M50 44C6 8 5 81 50 81S94 8 50 44" stroke="none" fill="#ffe0bd" />,
      'happy',
    ),
    '小猴',
  ],
  [
    'chick',
    '蛋黄小鸡',
    '🐥',
    bird('#ffda5b', <path d="M44 23Q35 6 49 16Q62 0 56 22" fill={gold} />),
    '小鸟',
  ],
  [
    'duck',
    '柠檬鸭子',
    '🦆',
    bird(cream, <path d="M44 21l-3 -9 11 7 6 -8" fill={cream} />, '#ff8f39', 'happy'),
    '小鸭',
  ],
  [
    'owl',
    '夜读猫头鹰',
    '🦉',
    bird(caramel, mirror(<circle cx="33" cy="51" r="16" fill={cream} />)),
    '小鸟',
  ],
  [
    'parrot',
    '薄荷鹦鹉',
    '🦜',
    bird(
      mint,
      <>
        <path d="M40 23Q26 4 47 13Q56 -1 58 20" fill={green} />
        <ellipse cx="50" cy="57" rx="30" ry="22" fill="#ffe9ad" stroke="none" />
      </>,
      red,
    ),
    '小鸟',
  ],
  [
    'octopus',
    '草莓章鱼',
    '🐙',
    <>
      <path
        d="M18 58C7 -4 93 -4 82 58Q102 74 81 79Q66 68 70 82Q60 94 50 78Q40 94 30 82Q34 68 19 79Q-2 74 18 58Z"
        fill="#ffa0ac"
      />
      <path d="M29 34q4 -9 13 -10" stroke={cream} strokeWidth="6" />
      {face(47, 1.2, 'oh')}
    </>,
    '海洋',
  ],
  [
    'whale',
    '喷水鲸鱼',
    '🐳',
    <>
      <path
        d="M72 53Q81 53 79 40Q93 39 91 54Q102 70 81 68C60 96 5 85 6 55C6 23 56 19 72 53Z"
        fill={blue}
      />
      <path d="M39 22Q39 10 28 10M45 23Q47 11 57 14" stroke="#4eaedc" strokeWidth="5" />
      <g transform="translate(-13 0)">{face(54)}</g>
    </>,
    '蓝鲸 海洋',
  ],
  [
    'jelly',
    '水晶水母',
    '🪼',
    <>
      {mirror(<path d="M23 55q-8 11 1 24M40 60q7 12 -2 27" stroke="#ae81cb" strokeWidth="6" />)}
      <path fill="#e0b2ed" d="M11 52C14 1 86 1 89 52Q89 69 70 61Q58 72 50 62Q40 72 30 61Q11 69 11 52Z" />
      {face(42, 1.15, 'sleep')}
    </>,
    '海洋',
  ],
  [
    'bee',
    '嗡嗡蜜蜂',
    '🐝',
    <>
      {mirror(
        <>
          <ellipse cx="24" cy="39" rx="18" ry="15" fill="#cdedff" />
          <path d="M41 32Q41 14 32 12" />
          <circle cx="32" cy="12" r="3" fill={ink} />
        </>,
      )}
      <rect x="21" y="27" width="58" height="60" rx="29" fill={gold} />
      <path d="M24 60Q50 68 76 60L74 69Q50 77 26 69Z" fill={ink} />
      {face(45, 0.9)}
    </>,
    '小蜜蜂 昆虫',
  ],
]
