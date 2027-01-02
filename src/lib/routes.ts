// Single source of truth for app URLs. Every in-app link, redirect and router.push must go through here.

type LoginOptions = {
  isAfterPasswordReset?: boolean;
};

const chroniclesBase = (locale: string) => `/${locale}/chronicles`;

export const routes = {
  home: (locale: string) => `/${locale}`,

  account: {
    login: (locale: string, opts?: LoginOptions) =>
      `/${locale}/account/login${opts?.isAfterPasswordReset ? "?reset=1" : ""}`,
    register: (locale: string) => `/${locale}/account/register`,
    resetPassword: (locale: string) => `/${locale}/account/reset-password`,
    /** Secret link of one reset request. */
    resetRequest: (locale: string, token: string) =>
      `/${locale}/account/reset-password/${token}`,
  },

  admin: {
    overview: (locale: string) => `/${locale}/admin`,
    login: (locale: string) => `/${locale}/admin/login`,
    hosts: (locale: string) => `/${locale}/admin/hosts`,
    requests: (locale: string) => `/${locale}/admin/requests`,
    games: (locale: string, query?: string) =>
      `/${locale}/admin/games${query ? `?q=${encodeURIComponent(query)}` : ""}`,
    game: (locale: string, gameId: string) => `/${locale}/admin/games/${gameId}`,
  },

  chronicles: {
    landing: (locale: string) => chroniclesBase(locale),
    play: (locale: string) => `${chroniclesBase(locale)}/play`,
    playRoom: (locale: string, sessionId: string) =>
      `${chroniclesBase(locale)}/play/room/${sessionId}`,
    bridge: (locale: string, query?: string) =>
      `${chroniclesBase(locale)}/bridge${query ? `?${query}` : ""}`,
    newGame: (locale: string) => `${chroniclesBase(locale)}/bridge/games/new`,
    editGame: (locale: string, gameId: string) =>
      `${chroniclesBase(locale)}/bridge/games/${gameId}/edit`,
    session: (locale: string, sessionId: string) =>
      `${chroniclesBase(locale)}/bridge/session/${sessionId}`,
  },
} as const;
