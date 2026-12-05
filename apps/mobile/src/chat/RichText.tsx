import { View } from 'react-native'
import { T, s } from '../ui'

// The little formatting the guide uses: paragraphs, lists and **bold**. Everything is plain Text.
const BULLET = /^\s*[-*•]\s+/
const NUMBER = /^\s*(\d{1,2})[.)]\s+/

const inline = (line: string) =>
  line.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <T key={i} style={s.strong}>{part}</T> : part.replace(/\*/g, '')))

export default function RichText({ text }: { text: string }) {
  return (
    <View style={{ gap: 6 }}>
      {text.split('\n').filter((l) => l.trim()).map((l, i) => {
        const number = NUMBER.exec(l)
        const mark = number ? `${number[1]}.` : BULLET.test(l) ? '•' : ''
        const body = l.replace(number ? NUMBER : BULLET, '').trim()
        return mark ? (
          <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            <T>{mark}</T>
            <T selectable style={s.grow}>{inline(body)}</T>
          </View>
        ) : <T key={i} selectable>{inline(body)}</T>
      })}
    </View>
  )
}
