// Just enough Markdown for our own posts: headings, paragraphs, lists, tables, bold and links.
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inline = (text: string) => escape(text)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '<a href="$2">$1</a>')

export function markdownHtml(source: string) {
  return source.split(/\n{2,}/).map((block) => {
    const lines = block.split('\n')
    const heading = block.match(/^(#{2,3}) (.*)$/)
    if (heading) return '<h' + heading[1].length + '>' + inline(heading[2]) + '</h' + heading[1].length + '>'
    if (lines.every((line) => /^(-|\d+\.) /.test(line))) {
      const tag = /^-/.test(lines[0]) ? 'ul' : 'ol'
      return '<' + tag + '>' + lines.map((line) => '<li>' + inline(line.replace(/^(-|\d+\.) /, '')) + '</li>').join('') + '</' + tag + '>'
    }
    if (lines.every((line) => line.startsWith('|'))) {
      const rows = lines.filter((line) => !/^[|\s:-]+$/.test(line)).map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()))
      return '<div class="table-scroll"><table>' + rows.map((cells, i) => '<tr>' + cells.map((cell) => (i ? '<td>' : '<th>') + inline(cell) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table></div>'
    }
    return '<p>' + lines.map(inline).join('<br>') + '</p>'
  }).join('')
}
