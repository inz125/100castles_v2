import { describe, expect, it } from 'vitest'
import { castles } from './castles'
import { distanceInMeters } from './distance'
import { michinoeki, nearbyMichinoeki } from './michinoeki'

const castle = (name: string) => castles.find((c) => c.name === name)!

describe('道の駅マスタ', () => {
  it('番号は 1 から連番で重複しない', () => {
    expect(michinoeki.map((s) => s.id)).toEqual(michinoeki.map((_, i) => i + 1))
  })

  it('愛知・岐阜・三重・静岡・長野の駅で、緯度経度が中部の範囲に収まる', () => {
    const prefectures = ['愛知県', '岐阜県', '三重県', '静岡県', '長野県']
    const outside = michinoeki.filter(
      (s) =>
        !prefectures.includes(s.prefecture) ||
        s.latitude < 33.5 ||
        s.latitude > 36.7 ||
        s.longitude < 135.7 ||
        s.longitude > 139.2,
    )
    expect(outside).toEqual([])
  })

  it('長野県は南信地域の駅だけを持つ', () => {
    const nagano = michinoeki.filter((s) => s.prefecture === '長野県')
    expect(nagano).toHaveLength(18)
    // 北信・東信・中信の駅（白馬・軽井沢方面など）は含まない
    expect(nagano.map((s) => s.name)).not.toContain('白馬')
  })
})

describe('紙の番号（D-61・D-68）', () => {
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i)
  const bookNumbersIn = (prefecture: string) =>
    michinoeki.filter((s) => s.prefecture === prefecture).map((s) => s.bookNumber)
  const station = (name: string) => michinoeki.find((s) => s.name === name)!

  it('愛知県は 1〜18 で、最後のマチテラス日進は紙にない', () => {
    expect(bookNumbersIn('愛知県')).toEqual([...range(1, 18), undefined])
  })

  it('岐阜県は 1〜56 のうち、駅マスタにない 6・15・43 を除いた番号が並ぶ', () => {
    expect(bookNumbersIn('岐阜県')).toEqual(range(1, 56).filter((n) => ![6, 15, 43].includes(n)))
  })

  it('三重県と長野県は 1〜18', () => {
    expect(bookNumbersIn('三重県')).toEqual(range(1, 18))
    expect(bookNumbersIn('長野県')).toEqual(range(1, 18))
  })

  it('静岡県は宇津ノ谷峠の 2 駅がどちらも 4 で、最後のそらっと牧之原は紙にない', () => {
    expect(bookNumbersIn('静岡県')).toEqual([...range(1, 4), ...range(4, 25), undefined])
    expect(station('宇津ノ谷峠（静岡側）').bookNumber).toBe(4)
    expect(station('宇津ノ谷峠（藤枝側）').bookNumber).toBe(4)
  })

  it('白鳥（白山文化の里 長滝の場所）は 7、パレットピアおおのは 56', () => {
    expect(station('白鳥').bookNumber).toBe(7)
    expect(station('パレットピアおおの').bookNumber).toBe(56)
  })

  it('紙にない駅は番号を持たない', () => {
    expect(station('マチテラス日進')).not.toHaveProperty('bookNumber')
    expect(station('そらっと牧之原')).not.toHaveProperty('bookNumber')
  })

  it('駅の番号（記録のキー）と駅の数は変わらない（D-62）', () => {
    expect(michinoeki).toHaveLength(135)
    expect(station('白鳥').id).toBe(25)
    expect(station('パレットピアおおの').id).toBe(72)
  })
})

describe('nearbyMichinoeki', () => {
  const inuyama = castle('犬山城')

  it('半径内の道の駅だけを、近い順に距離つきで返す', () => {
    const result = nearbyMichinoeki(inuyama, 20_000)
    expect(result.length).toBeGreaterThan(0)
    for (const { station, distanceMeters } of result) {
      expect(distanceMeters).toBe(distanceInMeters(inuyama, station))
      expect(distanceMeters).toBeLessThanOrEqual(20_000)
    }
    const distances = result.map((r) => r.distanceMeters)
    expect(distances).toEqual(distances.toSorted((a, b) => a - b))
  })

  it('半径を小さくすると件数が減る', () => {
    expect(nearbyMichinoeki(inuyama, 5_000).length).toBeLessThan(
      nearbyMichinoeki(inuyama, 30_000).length,
    )
  })

  it('半径ちょうどの距離も含む', () => {
    const [nearest] = nearbyMichinoeki(inuyama, 100_000)
    expect(nearbyMichinoeki(inuyama, nearest.distanceMeters)).toContainEqual(nearest)
  })

  it('対象外の地域の城には何も返さない', () => {
    expect(nearbyMichinoeki(castle('首里城'), 20_000)).toEqual([])
  })
})
