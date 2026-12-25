import React from 'react'
import { cream, pink, gold, red, green, blue, mint, mirror, radial, face, sparkle } from './drawing'

const leafGreen = '#92d563',
  lilac = '#be9ae7',
  orange = '#ff973e'
const leaves = mirror(<path fill={green} d="M50 89Q27 91 20 66Q44 65 50 89Z" />)
const stem = (
  <>
    <path d="M50 47V92" strokeWidth="5" />
    {leaves}
  </>
)
function flower(petals, color, center, rx, ry, mood = 'smile', withStem = false) {
  const y = withStem ? 37 : 50
  return (
    <>
      {withStem && stem}
      {radial(petals, y, <ellipse cx="50" cy={withStem ? 17 : 22} rx={rx} ry={ry} fill={color} />)}
      <circle cx="50" cy={y} r={withStem ? 16 : 21} fill={center} />
      {face(y - 2, withStem ? 0.6 : 0.8, mood)}
    </>
  )
}
function tulip(color, mood) {
  return (
    <>
      {stem}
      <path fill={color} d="M20 15Q32 16 38 24L50 7L62 24Q70 16 80 15C89 85 11 85 20 15Z" />
      {face(40, 1, mood)}
    </>
  )
}
function mushroom(color, spots) {
  return (
    <>
      <path fill={cream} d="M32 48H68L75 74Q77 90 50 90T25 74Z" />
      <path fill={color} d="M7 48C9 28 32 8 50 8S91 28 93 48Q93 59 50 59T7 48Z" />
      <g fill={cream} stroke="none">
        {spots}
      </g>
      {face(71, 0.86)}
    </>
  )
}
const trunk = <path d="M41 50L37 90H63L59 50" fill="#bc8257" />
const pot = (
  <>
    <path fill="#eb9160" d="M24 60H76L70 91H30Z" />
    <rect x="19" y="54" width="62" height="11" rx="4" fill="#ffb774" />
    {face(75, 0.7)}
  </>
)
function tree(color, fruit) {
  return (
    <>
      {trunk}
      <path
        fill={color}
        d="M25 71C-1 71 4 37 20 36C12 14 39 14 41 12Q57 -1 71 22Q88 22 82 40C106 53 87 79 64 70Q50 79 39 70Z"
      />
      {fruit &&
        mirror(
          <>
            <circle cx="28" cy="36" r="6" fill={fruit} />
            <circle cx="20" cy="56" r="5" fill={fruit} />
          </>,
        )}
      {face(49, 0.95, fruit ? 'smile' : 'happy')}
    </>
  )
}
function sprout(color) {
  return (
    <>
      <path d="M50 63V37" strokeWidth="5" />
      {mirror(<path fill={color} d="M50 39Q16 43 12 12Q47 6 50 39Z" />)}
    </>
  )
}
export const garden = [
  ['daisy', '奶油雏菊', '🌼', flower(8, cream, gold, 11, 16), '小白花 菊花'],
  ['tulip', '桃粉郁金香', '🌷', tulip(pink, 'happy'), '小花'],
  [
    'mushroom',
    '波点红蘑菇',
    '🍄',
    mushroom(
      red,
      <>
        <circle cx="26" cy="40" r="8" />
        <circle cx="50" cy="25" r="9" />
        <circle cx="74" cy="41" r="7" />
      </>,
    ),
    '蘑菇 小伞菌',
  ],
  [
    'seedling',
    '新芽盆栽',
    '🌱',
    <>
      {sprout(leafGreen)}
      {pot}
    </>,
    '绿植 嫩芽 小草',
  ],
  ['sunflower', '金色向日葵', '🌻', flower(12, gold, '#e59752', 9, 16, 'happy'), '太阳花'],
  [
    'sakura',
    '樱花团子',
    '🌸',
    <>
      {radial(5, 50, <path d="M50 50C22 40 25 1 42 8L50 16L58 8C75 1 78 40 50 50Z" fill="#ffb0c8" />)}
      <circle cx="50" cy="50" r="18" fill="#ffdbbf" />
      {face(48, 0.75)}
    </>,
    '粉花 春天',
  ],
  [
    'cactus',
    '开花仙人掌',
    '🌵',
    <>
      <path
        d="M33 66V56Q10 55 10 35C10 22 24 22 24 34Q24 41 33 41V25C33 4 67 4 67 25V36Q75 36 75 27C75 15 90 15 90 29Q90 51 67 51V66Z"
        fill={green}
      />
      <path d="M38 18Q25 11 36 7L43 11Q54 1 53 13L48 19Z" fill={pink} />
      {pot}
    </>,
    '多肉 盆栽',
  ],
  ['apple-tree', '苹果树', '🌳', tree(leafGreen, red), '果树'],
  ['cosmos', '粉色波斯菊', '🌸', flower(7, '#ff92aa', cream, 11, 14, 'happy', true), '粉花'],
  ['cornflower', '蓝矢车菊', '🌼', flower(6, blue, cream, 14, 14, 'sleep'), '蓝花'],
  ['violet', '紫罗兰', '🌸', flower(5, lilac, gold, 17, 15, 'smile', true), '紫花'],
  ['poppy', '虞美人', '🌺', flower(4, '#ff7966', gold, 22, 16, 'sleep'), '红花'],
  ['marigold', '橙色金盏花', '🌼', flower(10, orange, gold, 8, 12, 'oh', true), '橘花'],
  [
    'lily',
    '铃兰花',
    '🌼',
    <>
      <path d="M30 90Q22 1 66 20" strokeWidth="5" />
      <path d="M30 88Q46 64 65 74Q59 95 30 88ZM30 88Q-2 76 9 40Q28 54 30 88Z" fill={green} />
      <path
        d="M35 56Q41 52 41 41C42 10 83 10 84 41Q84 52 91 56Q83 69 73 60Q64 72 52 60Q40 68 35 56Z"
        fill={cream}
      />
      <g transform="translate(13 0)">{face(44, 0.78, 'sleep')}</g>
    </>,
    '小白花',
  ],
  [
    'lotus',
    '池塘荷花',
    '🪷',
    <>
      <ellipse cx="50" cy="76" rx="43" ry="12" fill={green} />
      <path fill="#ff8caa" d="M50 71Q24 41 50 8Q76 41 50 71Z" />
      {mirror(<path fill="#ffb5ce" d="M50 72Q14 75 11 24Q50 34 50 72Z" />)}
      <path fill="#ffd3dc" d="M50 78Q8 80 6 51Q27 49 50 59Q73 49 94 51Q92 80 50 78Z" />
      {face(63, 0.8)}
    </>,
    '莲花 夏天',
  ],
  [
    'rose',
    '丝绒玫瑰',
    '🌹',
    <>
      {stem}
      <path fill={red} d="M27 33Q21 10 49 11Q74 0 75 30L81 25Q85 64 50 64T19 24Z" />
      <path d="M21 25Q47 25 57 35M78 25Q53 23 41 36M36 23Q48 12 60 21" />
      {face(46, 0.95, 'sleep')}
    </>,
    '红花',
  ],
  [
    'clover',
    '幸运四叶草',
    '🍀',
    <>
      {radial(4, 50, <path fill={leafGreen} d="M50 50C-2 20 39 -5 50 14C61 -5 102 20 50 50Z" />)}
      <circle cx="50" cy="50" r="17" stroke="none" fill={leafGreen} />
      {face(49, 0.84)}
    </>,
    '三叶草 幸运草',
  ],
  [
    'leaf',
    '微风绿叶',
    '🍃',
    <>
      <path fill={green} d="M21 76Q-5 14 78 8Q105 91 21 76Z" />
      <path d="M10 90L36 66M60 34L77 11M63 30H76" />
      {face(49, 1, 'happy')}
    </>,
    '树叶',
  ],
  [
    'maple',
    '秋日枫叶',
    '🍁',
    <>
      <path d="M50 92V72" strokeWidth="5" />
      <path
        fill={orange}
        d="M50 79L23 82L27 71L5 48L19 46L16 30L37 40L32 18L42 23L50 5L58 23L68 18L63 40L84 30L81 46L95 48L73 71L77 82Z"
      />
      {face(56, 1.03)}
    </>,
    '秋天 红叶',
  ],
  [
    'acorn',
    '橡果宝宝',
    '🌰',
    <>
      <path fill="#e6a161" d="M22 37Q16 75 50 91Q84 75 78 37Z" />
      <path d="M49 24Q47 12 58 8" strokeWidth="6" />
      <path fill="#a9724e" d="M16 40C16 11 84 11 84 40Q84 48 50 48T16 40Z" />
      <path d="M29 35l4 -6M45 36l5 -7M61 36l5 -6" stroke="#ffd591" />
      {face(61, 0.96)}
    </>,
    '松果 秋天',
  ],
  [
    'pine',
    '小松树',
    '🌲',
    <>
      {trunk}
      <path d="M50 6L22 39H32L15 58H26L8 78H92L74 58H85L68 39H78Z" fill="#55b38a" />
      {face(57, 1)}
    </>,
    '森林 圣诞树',
  ],
  ['oak', '森林大树', '🌳', tree(green), '绿树'],
  ['blossom-tree', '春日樱花树', '🌸', tree('#ffacc1', cream), '春天'],
  [
    'ginkgo',
    '金秋银杏',
    '🍂',
    <>
      <path d="M50 69Q53 84 66 91" strokeWidth="5" />
      <path fill={gold} d="M50 75L6 38Q8 22 23 25Q24 8 44 15L50 31L56 15Q76 8 77 25Q92 22 94 38Z" />
      {face(44, 1, 'sleep')}
    </>,
    '秋天 落叶 树叶',
  ],
  [
    'succulent',
    '薄荷多肉',
    '🪴',
    <>
      <path fill={mint} d="M50 56Q23 34 50 7Q77 34 50 56Z" />
      {mirror(<path d="M50 59Q13 59 13 22Q50 22 50 59Z" fill={green} />)}
      <path fill={leafGreen} d="M50 60Q13 66 8 40Q34 36 50 50Q66 36 92 40Q87 66 50 60Z" />
      {pot}
    </>,
    '盆栽 绿植',
  ],
  [
    'shroom',
    '奶油香菇',
    '🍄',
    mushroom('#bc835e', <path d="M30 27l20 5 20 -5 -12 11 11 11 -19 -6 -19 6 11 -11Z" />),
    '蘑菇',
  ],
  [
    'bamboo',
    '翠竹新笋',
    '🎋',
    <>
      <path fill="#f3d980" d="M15 76Q13 43 58 8Q54 25 69 42Q89 65 83 78Q50 95 15 76Z" />
      <path d="M55 22Q34 42 69 42M22 51Q44 49 55 32" fill={leafGreen} />
      <path d="M16 69L31 83M81 67L67 84" stroke={green} strokeWidth="5" />
      {face(62)}
    </>,
    '春笋 竹笋',
  ],
  [
    'strawberry',
    '草莓妹妹',
    '🍓',
    <>
      <path d="M50 90C33 90 -24 16 50 23C124 16 67 90 50 90Z" fill="#ff726e" />
      <path d="M50 36L39 28L23 32L34 19L29 11L45 16L51 6L57 16L72 12L67 21L77 32L61 28Z" fill={green} />
      {mirror(<path d="M24 43v2M34 64v2M43 74v2" stroke={cream} />)}
      {face(49)}
    </>,
    '水果',
  ],
  [
    'cherries',
    '双子樱桃',
    '🍒',
    <>
      <path d="M27 57Q51 33 48 16L73 56" strokeWidth="5" />
      <path fill={green} d="M48 16Q65 2 86 19Q69 37 48 16Z" />
      {mirror(<circle cx="29" cy="66" r="22" fill={red} />)}
      <g transform="translate(-21 0)">{face(64, 0.72)}</g>
      <g transform="translate(21 0)">{face(64, 0.72, 'happy')}</g>
    </>,
    '水果',
  ],
  [
    'peach',
    '蜜桃宝宝',
    '🍑',
    <>
      <path fill={green} d="M50 28Q51 4 87 10Q78 34 50 28Z" />
      <path fill="#ffa7a5" d="M50 90C-13 68 6 10 50 27C94 10 113 68 50 90Z" />
      <path d="M50 27q8 6 8 12" />
      {face(54, 1.2, 'sleep')}
    </>,
    '桃子 水果',
  ],
  [
    'mandarin',
    '元气橘子',
    '🍊',
    <>
      <path fill={green} d="M52 28Q34 1 13 14Q28 34 52 28Z" />
      <path d="M50 29l6 -17" strokeWidth="5" />
      <ellipse cx="50" cy="57" rx="39" ry="33" fill={orange} />
      {face(56, 1.22, 'happy')}
      {sparkle(85, 24, 0.75)}
    </>,
    '橙子 桔子 水果',
  ],
  [
    'berry',
    '蓝莓小果',
    '🫐',
    <>
      <path fill={mint} d="M50 33Q14 38 14 11Q43 5 50 33Q60 4 86 14Q79 41 50 33Z" />
      <circle cx="50" cy="56" r="35" fill="#9bafed" />
      <path fill="#6866af" d="M50 26l5 6 8 1 -7 5 2 5 -8 -3 -8 3 2 -5 -7 -5 8 -1Z" />
      {face(59, 1.08)}
    </>,
    '水果',
  ],
]
