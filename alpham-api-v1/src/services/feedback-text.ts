export const formatId = (id: number): string => `FB-${id}`;

export const releaseFailedText = (id: number): string => `*${formatId(id)}* · build hoặc deploy lỗi`;

/** Chặn khách chèn <!channel>, mention hay link giả vào tin Slack. */
export const escapeSlack = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
