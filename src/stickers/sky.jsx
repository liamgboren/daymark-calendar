import React from 'react'
import { cream, pink, gold, red, green, blue, mint, mirror, radial, face, sparkle } from './drawing'

const white = '#fffefa',
  mist = '#e2edff',
  rain = '#479bdf',
  purple = '#ae99ee',
  grey = '#b7b5d6'
function sun(mood = 'happy') {
  return (
    <>
      {radial(12, 50, <path d="M50 6V13" stroke="#f58b31" strokeWidth="6" />)}
      <circle cx="50" cy="50" r="29" fill={gold} />
      {face(48, 1.05, mood)}
    </>
  )
}
function cloud(fill = white, mood = 'smile', y = 0) {
  return (
    <g transform={`translate(0 ${y})`}>
      <path fill={fill} d="M24 76C0 76 0 43 22 43C21 19 57 13 65 35Q84 30 83 48C100 52 96 76 79 76Z" />
      {face(54, 1.1, mood)}
    </g>
  )
}
function star(mood) {
  return (
    <>
      <path
        fill={gold}
        d="M43 14Q50 0 57 14L67 33L88 36Q99 38 91 48L75 62L78 83Q80 94 70 89L50 79L30 89Q20 94 22 83L25 62L9 48Q1 38 12 36L33 33Z"
      />
      {face(53, 1.12, mood)}
    </>
  )
}
const moon = (
  <>
    <path d="M48 10C-8 17 -2 89 52 89Q83 87 91 56Q48 70 48 10Z" fill="#ffe18a" />
    <g transform="translate(-11 0) rotate(23 50 54)">{face(53, 0.85, 'sleep')}</g>
  </>
)
const bolt = <path fill={gold} d="M47 48H70L54 67H65L32 94L40 73H30Z" />
const drops = <path d="M29 70l-6 13M52 72l-7 18M75 70l-6 13" stroke={rain} strokeWidth="6" />
const snow = radial(6, 50, <path d="M50 9V50M38 17L50 29L62 17" stroke="#5cb2db" strokeWidth="5" />)
const rainbow = (
  <>
    {['#fa7169', gold, '#84d59a', '#74b8f1', purple].map((color, k) => (
      <path
        key={color}
        d={`M${9 + k * 7} 65a${41 - k * 7} ${41 - k * 7} 0 0 1 ${82 - k * 14} 0`}
        stroke={color}
        strokeWidth="8"
      />
    ))}
  </>
)
function small(x, y, scale, child) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>{child}</g>
}
function horizon(fill, rise) {
  return (
    <>
      {rise && (
        <path d="M11 50l6 1M20 28l6 5M50 13v7M80 28l-6 5M89 50l-6 1" stroke="#f09c33" strokeWidth="5" />
      )}
      <path d="M20 61A30 30 0 1 1 80 61Z" fill={fill} />
      {face(46, 1, rise ? 'happy' : 'sleep')}
      <path d="M5 61H95L86 70H14Z" fill={blue} />
      <path fill={blue} d="M14 70H86Q50 91 14 70Z" stroke="none" />
      <path d="M14 70H86M26 79H74M39 87H61" stroke={rain} strokeWidth="5" />
    </>
  )
}
export const sky = [
  ['sun', '晴天太阳', '☀️', sun(), '阳光 晴朗'],
  [
    'crescent',
    '晚安月牙',
    '🌙',
    <>
      {moon}
      {sparkle(72, 29)}
      {sparkle(87, 40, 0.48, pink)}
    </>,
    '月亮 星空 弯月',
  ],
  ['cloud', '棉花云朵', '☁️', cloud(mist), '白云 阴天'],
  [
    'rainbow',
    '双云彩虹',
    '🌈',
    <>
      {rainbow}
      {mirror(small(0, 41, 0.47, cloud()))}
    </>,
    '雨后',
  ],
  ['star', '闪闪星星', '⭐', star('smile'), '星空 五角星'],
  [
    'rain',
    '小雨滴答',
    '🌧️',
    <>
      {drops}
      {cloud(mist, 'oh', -13)}
    </>,
    '雨天 下雨 乌云',
  ],
  [
    'saturn',
    '桃子土星',
    '🪐',
    <>
      <circle cx="50" cy="50" r="33" fill="#ffac93" />
      <path d="M17 54C-39 116 143 40 80 35L82 42C98 41 15 82 19 62Z" fill="#ffe397" />
      {face(43, 0.94)}
      {sparkle(83, 14, 0.64)}
      {sparkle(15, 86, 0.6)}
    </>,
    '宇宙 星球 行星',
  ],
  [
    'partly',
    '晴间多云',
    '⛅',
    <>
      {small(24, 0, 0.73, sun())}
      {small(1, 26, 0.81, cloud())}
    </>,
    '太阳 白云 晴天',
  ],
  [
    'full-moon',
    '月圆之夜',
    '🌕',
    <>
      <circle cx="50" cy="50" r="38" fill="#ffeab2" />
      <g fill="#e8c189" stroke="none">
        <circle cx="35" cy="29" r="7" />
        <circle cx="51" cy="24" r="4" />
        <circle cx="68" cy="72" r="6" />
      </g>
      {face(50, 1.18, 'sleep')}
      {sparkle(84, 21, 0.75)}
    </>,
    '月亮 满月 中秋 星空',
  ],
  [
    'meteor',
    '许愿流星',
    '🌠',
    <>
      <path d="M25 54Q45 30 91 9L64 43L88 36L47 77Z" fill="#ff9b74" />
      <path d="M42 52L74 27L56 53L72 47L47 66" stroke="none" fill={gold} />
      {small(1, 30, 0.68, star('happy'))}
      {sparkle(22, 25, 0.8)}
    </>,
    '星星 星空',
  ],
  [
    'twinkle',
    '星光点点',
    '✨',
    <>
      {sparkle(45, 52, 3.55)}
      {sparkle(79, 22, 1.1, pink)}
      {sparkle(80, 75, 0.84, mint)}
      {small(5, 11, 0.8, face(50, 0.94))}
    </>,
    '星星 闪耀',
  ],
  [
    'night',
    '月夜微云',
    '🌙',
    <>
      {small(24, -1, 0.78, moon)}
      {small(1, 33, 0.75, cloud(mist, 'sleep'))}
      {sparkle(23, 22, 0.78)}
    </>,
    '月亮 夜晚 晚安',
  ],
  [
    'earth',
    '蓝色地球',
    '🌍',
    <>
      <circle cx="50" cy="50" r="39" fill={blue} />
      <path
        fill={green}
        stroke="none"
        d="M14 44Q20 19 41 14L45 27L32 32L28 46ZM52 13Q80 15 87 44L67 37L69 25L58 28ZM18 68L37 64L48 76L43 87Q28 85 18 68M67 67L86 58L78 73L64 82Z"
      />
      {face(50, 1.12)}
      {sparkle(15, 16, 0.64)}
    </>,
    '星球 宇宙',
  ],
  [
    'mars',
    '火星来信',
    '🪐',
    <>
      <circle cx="50" cy="50" r="35" fill="#ff9c79" />
      <path d="M26 32Q46 24 61 30M38 72Q56 79 72 66" stroke={red} strokeWidth="7" />
      {face(48, 1, 'oh')}
      {sparkle(85, 25, 0.9)}
      {sparkle(15, 75, 0.7, blue)}
    </>,
    '宇宙 星球 行星',
  ],
  [
    'ufo',
    '飞碟访客',
    '🛸',
    <>
      <path fill={mint} d="M22 51C17 1 83 1 78 51Z" />
      {face(34, 0.92)}
      <ellipse cx="50" cy="58" rx="44" ry="15" fill={purple} />
      {mirror(<circle cx="23" cy="57" r="5" fill={cream} />)}
      <circle cx="50" cy="59" r="6" fill={gold} />
      <path d="M32 80l-4 6M50 82v8M68 80l4 6" stroke={gold} strokeWidth="5" />
    </>,
    '星空 太空 飞船 外星人',
  ],
  [
    'rocket',
    '升空火箭',
    '🚀',
    <g transform="rotate(35 50 50)">
      <path d="M38 74Q36 86 50 94Q64 86 62 74" fill={gold} />
      {mirror(<path d="M34 50Q13 52 15 81L34 68Z" fill={red} />)}
      <path fill={white} d="M50 6Q80 29 67 74H33Q20 29 50 6Z" />
      <path d="M50 6Q61 14 66 28H34Q39 14 50 6Z" fill={red} />
      <circle cx="50" cy="48" r="16" fill={blue} />
      {face(47, 0.57)}
    </g>,
    '星空 太空 宇宙',
  ],
  [
    'storm',
    '雷阵雨',
    '⛈️',
    <>
      {cloud(grey, 'oh', -13)}
      {bolt}
      <path d="M24 71l-5 11M77 71l-5 11" stroke={rain} strokeWidth="5" />
    </>,
    '雷电 下雨 雨天',
  ],
  [
    'lightning',
    '活力闪电',
    '⚡',
    <>
      <path fill={gold} d="M46 7H78L56 40H85L29 94L39 62H15Z" />
      {face(48, 0.82)}
    </>,
    '打雷',
  ],
  [
    'snowflake',
    '冰晶雪花',
    '❄️',
    <>
      {snow}
      <circle cx="50" cy="50" r="19" fill="#bcf1ff" />
      {face(48, 0.75)}
    </>,
    '冬天 下雪',
  ],
  [
    'snowfall',
    '飘雪云朵',
    '🌨️',
    <>
      {cloud(mist, 'sleep', -13)}
      {mirror(small(10, 65, 0.28, snow))}
      {small(35, 69, 0.3, snow)}
    </>,
    '冬天 下雪 雪花',
  ],
  [
    'snowman',
    '围巾雪人',
    '⛄',
    <>
      {mirror(<path d="M37 71L9 51M16 56V45" strokeWidth="5" />)}
      <ellipse cx="50" cy="72" rx="29" ry="21" fill={mist} />
      <circle cx="50" cy="38" r="24" fill={white} />
      {face(39, 0.91)}
      <path fill={red} d="M27 29Q29 3 53 12Q70 12 73 29Z" />
      <circle cx="50" cy="10" r="6" fill={cream} />
      <rect x="24" y="55" width="52" height="11" rx="5" fill={red} />
      <path d="M58 65l3 17 11 -4 -4 -13Z" fill={red} />
      <path d="M46 74v1M46 83v1" strokeWidth="5" />
    </>,
    '冬天 下雪',
  ],
  [
    'umbrella',
    '草莓雨伞',
    '☔',
    <>
      <path d="M50 10V79Q50 96 35 89Q31 86 31 80" strokeWidth="5" />
      <path fill={pink} d="M6 57C9 2 91 2 94 57Q81 46 67 57Q50 46 33 57Q19 46 6 57Z" />
      {face(37, 1.13)}
      {mirror(<path d="M18 16l-4 8" stroke={rain} strokeWidth="5" />)}
    </>,
    '下雨 雨天',
  ],
  [
    'drop',
    '透明雨滴',
    '💧',
    <>
      <path d="M50 6C40 26 16 39 16 60C16 101 84 101 84 60C84 39 60 26 50 6Z" fill={blue} />
      <path d="M30 50l7 -10" stroke={white} strokeWidth="6" />
      {face(59, 1.1)}
    </>,
    '水滴 露珠',
  ],
  [
    'wind',
    '呼呼微风',
    '🌬️',
    <>
      {small(1, 1, 0.85, cloud(white, 'oh'))}
      <path
        d="M48 70H83Q99 69 91 56Q86 50 81 57M32 80H70Q81 82 75 90M13 70H34"
        stroke={rain}
        strokeWidth="5"
      />
    </>,
    '刮风 大风',
  ],
  [
    'fog',
    '清晨薄雾',
    '🌫️',
    <>
      {cloud('#d5d6e2', 'sleep', -10)}
      <path d="M10 64H55M70 64H86M24 76H91M9 87H68" stroke="#939abe" strokeWidth="6" />
    </>,
    '雾天 阴天',
  ],
  [
    'pink-cloud',
    '粉色晚霞',
    '☁️',
    <>
      {cloud('#ffb2c8', 'happy')}
      {sparkle(18, 24, 0.8)}
      {sparkle(80, 79, 0.74)}
    </>,
    '云朵 夕阳',
  ],
  ['rise', '海上日出', '🌅', horizon(gold, true), '太阳 清晨 早安'],
  [
    'set',
    '橘子日落',
    '🌇',
    <>
      {horizon('#ff8968', false)}
      <path d="M8 33H30M68 25H94M79 17H89" stroke={pink} strokeWidth="5" />
    </>,
    '太阳 夕阳 黄昏',
  ],
  [
    'wave',
    '浪花朵朵',
    '🌊',
    <>
      <path d="M6 75Q18 73 26 44C38 4 90 6 93 47C61 27 44 72 93 72Q73 104 6 75Z" fill={blue} />
      <path d="M24 49C30 7 89 0 93 47Q75 35 66 53Q57 54 57 43Q49 55 42 44Q35 57 24 49" fill={white} />
      {face(65, 0.94)}
    </>,
    '海浪 大海 夏天',
  ],
  [
    'mountain',
    '云端雪山',
    '🏔️',
    <>
      <path fill={blue} d="M7 82L45 15Q50 6 55 15L93 82Z" />
      <path fill={white} d="M27 46L45 15Q50 6 55 15L73 46L58 40L50 49L40 39Z" />
      {face(64)}
      {sparkle(80, 24, 0.73)}
    </>,
    '山峰 冬天',
  ],
  [
    'hot',
    '酷夏太阳',
    '☀️',
    <>
      {sun('smile')}
      <path d="M25 42H75Q73 61 55 51L50 45L45 51Q27 61 25 42Z" fill="#54495a" />
      {mirror(<path d="M33 48l4 -3" stroke={white} strokeWidth="2" />)}
    </>,
    '墨镜 晴天 夏天 高温',
  ],
  [
    'sunshower',
    '太阳雨',
    '🌦️',
    <>
      {small(36, 0, 0.62, sun())}
      {small(0, 9, 0.81, cloud(mist, 'happy'))}
      {small(0, 15, 0.86, drops)}
    </>,
    '下雨 雨天 阵雨',
  ],
]
