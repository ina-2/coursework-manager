export type InvitationEmailContent = {
  subject: string;
  html: string;
  text: string;
};

type InvitationEmailInput = {
  appName: string;
  schoolName: string;
  administratorName: string;
  supportEmail: string;
  invitationUrl: string;
};

export function validateAppBaseUrl(rawUrl: string, nodeEnv: string | undefined) {
  let url: URL;
  try { url = new URL(rawUrl); } catch { throw new Error("APP_BASE_URL must be a valid absolute URL"); }
  if (url.username || url.password || url.search || url.hash) throw new Error("APP_BASE_URL must not contain credentials, query, or fragment");
  if (nodeEnv === "production" && url.protocol !== "https:") throw new Error("APP_BASE_URL must use HTTPS in production");
  if (!new Set(["http:", "https:"]).has(url.protocol)) throw new Error("APP_BASE_URL must use HTTP or HTTPS");
  return url;
}

export function buildTeacherInvitationUrl(baseUrl: URL, token: string) {
  const invitationUrl = new URL("teacher-register", ensureTrailingSlash(baseUrl));
  invitationUrl.searchParams.set("token", token);
  return invitationUrl.toString();
}

export function renderTeacherInvitationEmail(input: InvitationEmailInput): InvitationEmailContent {
  const appName = singleLine(input.appName);
  const schoolName = singleLine(input.schoolName);
  const administratorName = singleLine(input.administratorName);
  const supportEmail = singleLine(input.supportEmail);
  const invitationUrl = input.invitationUrl;
  return {
    subject: `${schoolName}から教師アカウントへの招待`,
    html: `<!doctype html><html lang="ja"><body><h1>${escapeHtml(appName)} 教師アカウントへの招待</h1><p>${escapeHtml(schoolName)}の${escapeHtml(administratorName)}さんから、教師として招待されました。</p><p>この招待は発行から72時間、1回限り有効です。</p><p><a href="${escapeHtml(invitationUrl)}">教師アカウントを作成する</a></p><p>心当たりがない場合は、何も操作する必要はありません。</p><p>お問い合わせ: ${escapeHtml(supportEmail)}</p></body></html>`,
    text: `${appName} 教師アカウントへの招待\n\n${schoolName}の${administratorName}さんから、教師として招待されました。\nこの招待は発行から72時間、1回限り有効です。\n\n教師アカウントを作成する:\n${invitationUrl}\n\n心当たりがない場合は、何も操作する必要はありません。\nお問い合わせ: ${supportEmail}`,
  };
}

export function renderTeacherRegistrationCompleteEmail(input: { appName: string; schoolName: string; supportEmail: string }) {
  const appName = singleLine(input.appName);
  const schoolName = singleLine(input.schoolName);
  const supportEmail = singleLine(input.supportEmail);
  return {
    subject: `${appName} 教師アカウント作成完了`,
    html: `<!doctype html><html lang="ja"><body><h1>教師アカウントを作成しました</h1><p>${escapeHtml(schoolName)}の${escapeHtml(appName)}で教師アカウントの登録が完了しました。</p><p>心当たりがない場合は ${escapeHtml(supportEmail)} へお問い合わせください。</p></body></html>`,
    text: `教師アカウントを作成しました\n\n${schoolName}の${appName}で教師アカウントの登録が完了しました。\n心当たりがない場合は ${supportEmail} へお問い合わせください。`,
  };
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

function singleLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function ensureTrailingSlash(url: URL) {
  const copy = new URL(url);
  if (!copy.pathname.endsWith("/")) copy.pathname += "/";
  return copy;
}
