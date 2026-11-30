// Lexical retrieval over real text chunks; no embedding service or persistent index.
const STOP = new Set('va la cua co cac nhung trong cho toi ban hay ve voi mot nhieu duoc gi nao nhu the thi o tu khi tai lieu so sanh tom tat'.split(' '));
function tokens(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .split(/[^a-z0-9]+/).filter(word => word.length > 1 && !STOP.has(word));
}
function chunks(document, pages) {
  const result = [];
  for (const page of pages) {
    const text = page.text.replace(/\r/g, '').trim();
    for (let start = 0; start < text.length; start += 1000) {
      const excerpt = text.slice(start, start + 1200).trim();
      if (excerpt) result.push({ documentId: document.id, title: document.title, page: page.page,
        chunk: result.length + 1, excerpt });
      if (start + 1200 >= text.length) break;
    }
  }
  return result;
}
function retrieve(all, question, limit = 12) {
  const query = [...new Set(tokens(question))];
  if (!query.length) return [];
  const prepared = all.map(chunk => ({ chunk, terms: tokens(chunk.excerpt), title: new Set(tokens(chunk.title)) }));
  const frequency = new Map(query.map(word => [word, prepared.filter(row => row.terms.includes(word)).length]));
  const ranked = prepared.map(({ chunk, terms, title }) => {
    let score = 0;
    for (const word of query) {
      const count = terms.filter(term => term === word).length;
      // A title match alone is not evidence of relevant source content.
      if (count) score += Math.log(1 + (all.length + 1) / (1 + frequency.get(word))) * count / (count + 1.2) + (title.has(word) ? 0.4 : 0);
    }
    return { ...chunk, score };
  }).filter(chunk => chunk.score > 0).sort((a, b) => b.score - a.score || a.documentId - b.documentId || a.chunk - b.chunk);
  // Give each matching document a place before adding more passages from one document.
  const chosen = [], seen = new Set();
  for (const chunk of ranked) if (!seen.has(chunk.documentId) && chosen.length < limit) { chosen.push(chunk); seen.add(chunk.documentId); }
  for (const chunk of ranked) if (chosen.length < limit && !chosen.includes(chunk)) chosen.push(chunk);
  return chosen.map(({ score, ...chunk }, index) => ({ ...chunk, id: index + 1 }));
}
function validateAnswer(reply, sources) {
  if (typeof reply !== 'string' || !reply.trim() || reply.length > 16000) throw new Error('INVALID_ANSWER');
  const cited = [...reply.matchAll(/\[(\d+)\]/g)].map(match => Number(match[1]));
  if (!cited.length || cited.some(id => !sources.some(source => source.id === id))) throw new Error('INVALID_CITATIONS');
  return sources.filter(source => cited.includes(source.id));
}
module.exports = { chunks, retrieve, validateAnswer };
