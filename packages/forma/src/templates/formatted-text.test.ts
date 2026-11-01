import { describe, expect, it } from 'vitest'
import { formatSelection, formattedText, parseFormattedText } from './formatted-text'
import { getBannerTemplate } from './banner-templates'

describe('formatting per template field', () => {
  it('supports nested styles while keeping disabled markup literal', () => {
    const runs = parseFormattedText('==**tebal** dan *miring*==', ['highlight', 'bold', 'italic'])
    expect(runs.every(run => run.highlight)).toBe(true)
    expect(runs.find(run => run.text === 'tebal')?.bold).toBe(true)
    expect(runs.find(run => run.text === 'miring')?.italic).toBe(true)
    expect(parseFormattedText('**tebal** *miring* ==sorot==', ['highlight']).map(run => run.text).join('')).toBe('**tebal** *miring* sorot')
    expect(parseFormattedText('**literal**', ['italic']).some(run => run.italic)).toBe(false)
    expect(parseFormattedText('==belum ditutup', ['highlight'])[0].text).toBe('==belum ditutup')
  })
  it('wraps and removes selection markers and toggles entire list lines', () => {
    const result = formatSelection('halo dunia', 5, 10, 'highlight')
    expect(result).toEqual({ text: 'halo ==dunia==', start: 7, end: 12 })
    expect(formatSelection(result.text, result.start, result.end, 'highlight').text).toBe('halo dunia')
    const list = formatSelection('satu\ndua', 1, 7, 'list')
    expect(list.text).toBe('- satu\n- dua')
    expect(formatSelection(list.text, 0, list.text.length, 'list').text).toBe('satu\ndua')
  })
  it('lays out explicit line breaks, lists and styled spans inside the export bounds', () => {
    const scene = formattedText({ text: '==sorot==\n- **tebal** *miring*\npanjangsekalisampaiterpotong', formats: ['highlight', 'bold', 'italic', 'list'], x: 10, y: 20, width: 160, height: 90, fontSize: 20, fontFamily: 'Figtree', fontWeight: '400', lineHeight: 1.2, fill: '#fff', highlightFill: '#ff0', measure: text => Array.from(text).length * 10 })
    if (scene.type !== 'RichText') throw new Error('Expected rich text')
    expect(scene.spans[0].fill).toBe('#ff0')
    expect(scene.spans.some(span => span.text.includes('•'))).toBe(true)
    expect(scene.spans.some(span => span.fontWeight === '700')).toBe(true)
    expect(scene.spans.some(span => span.fontWeight === 'italic 400')).toBe(true)
    expect(scene.spans.at(-1)?.text.endsWith('…')).toBe(true)
    for (const span of scene.spans) {
      expect(span.x + span.text.length * 10).toBeLessThanOrEqual(170)
      expect(span.y + 24).toBeLessThanOrEqual(110)
    }
  })
  it('registers the Fly frame and embedded Evetry logo, with highlight-only title', () => {
    const template = getBannerTemplate('tiktok-cover')!
    expect(template.assets?.evetryLogo).toBeTruthy()
    expect(template.inputs.find(input => input.id === 'title')?.formats).toEqual(['highlight'])
    expect(template.layout?.layers.find(layer => layer.id === 'frame')?.nodes.some(node => node.id === 'border')).toBe(true)
    expect(template.layout?.layers.find(layer => layer.id === 'logo')?.nodes[0].image).toEqual({ bind: 'assets.evetryLogo' })
    expect(template.canvas).toEqual({ width: 1080, height: 1350, aspectRatio: '4:5' })
  })
})
