export type Score = { score_type: string; score: number };

// Trung bình cộng của: hướng dẫn, phản biện, trung bình hội đồng
export function finalGrade(scores: Score[]) {
  const parts = ["advisor", "reviewer", "committee"].map((type) => {
    const list = scores.filter((s) => s.score_type === type);
    if (list.length === 0) return null;
    return list.reduce((sum, s) => sum + Number(s.score), 0) / list.length;
  });
  if (parts.some((p) => p === null)) return null;
  return ((parts as number[]).reduce((a, b) => a + b, 0) / 3).toFixed(2);
}
