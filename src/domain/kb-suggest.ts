const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "have",
  "has",
  "not",
  "are",
  "was",
  "were",
  "but",
  "can",
  "cannot",
  "cant",
  "after",
  "when",
  "into",
  "all",
  "any",
  "our",
  "user",
  "users",
  "issue",
  "problem",
  "please",
  "need",
  "help",
]);

export function tokenizeKeywords(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9.\-_/\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  return new Set(tokens);
}

export interface SuggestableArticle {
  id: string;
  title: string;
  category: string;
  issueType: string;
  symptoms: string;
  tags: readonly string[];
}

export interface TicketSuggestionContext {
  title: string;
  description: string;
  category: string;
  caseIssueType?: string | null;
  excludeArticleIds?: ReadonlySet<string>;
}

export function suggestKbArticles<T extends SuggestableArticle>(
  ticket: TicketSuggestionContext,
  articles: readonly T[],
  limit: number = 3
): T[] {
  const ticketTokens = tokenizeKeywords(
    `${ticket.title} ${ticket.description}`
  );

  const scored: Array<{ article: T; score: number }> = [];

  for (const article of articles) {
    if (ticket.excludeArticleIds?.has(article.id)) continue;

    let score = 0;

    if (ticket.caseIssueType && article.issueType === ticket.caseIssueType) {
      score += 8;
    }

    if (article.category === ticket.category) {
      score += 3;
    }

    const articleTokens = tokenizeKeywords(
      `${article.title} ${article.symptoms} ${article.tags.join(" ")}`
    );

    let overlap = 0;
    for (const tok of ticketTokens) {
      if (articleTokens.has(tok)) {
        overlap += 2;
      } else {
        for (const aTok of articleTokens) {
          if (
            (tok.length >= 4 && aTok.startsWith(tok)) ||
            (aTok.length >= 4 && tok.startsWith(aTok))
          ) {
            overlap += 1;
            break;
          }
        }
      }
    }

    score += overlap;

    if (score > 0) {
      scored.push({ article, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.article);
}
