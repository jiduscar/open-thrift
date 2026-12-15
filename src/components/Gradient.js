import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

/** Fills its parent with a linear gradient. stops: [[offset, color, opacity?]]; from/to are 0-1 points. */
export default function Gradient({ stops, from = { x: 0, y: 0 }, to = { x: 0, y: 1 }, style }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="g" x1={from.x} y1={from.y} x2={to.x} y2={to.y}>
            {stops.map(([o, col, op = 1], i) => <Stop key={i} offset={o} stopColor={col} stopOpacity={op} />)}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#g)" />
      </Svg>
    </View>
  )
}
