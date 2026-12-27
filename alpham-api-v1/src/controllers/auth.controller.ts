import type { Request } from 'express';
import type { Reply } from '../api.ts';
import { cookieOptions, OAUTH_COOKIE, OAUTH_COOKIE_PATH, readCookie, SESSION_COOKIE } from '../middlewares/cookies.ts';
import { LoginError, OAUTH_STATE_MS, SESSION_MAX_MS, type AuthService } from '../services/auth.service.ts';
import { ok } from '../views/envelope.ts';

const queryText = (value: unknown): string => (typeof value === 'string' ? value : '');

const redirect = (res: Reply<'googleCallback'>, url: string): void => {
  res.status(302).location(url).end();
};

export function createAuthController(auth: AuthService, publicBaseUrl: string, isAdmin: (email: string) => boolean) {
  const sessionCookie = cookieOptions(publicBaseUrl);
  const oauthCookie = cookieOptions(publicBaseUrl, OAUTH_COOKIE_PATH);

  function failLogin(res: Reply<'googleCallback'>, error: unknown): void {
    if (!(error instanceof LoginError)) throw error;
    if (error.code === 'failed') console.error('Đăng nhập Google lỗi:', error.cause);
    redirect(res, `/?login_error=${error.code}`);
  }

  return {
    async login(_req: Request, res: Reply<'googleLogin'>) {
      try {
        const { state, url } = await auth.begin();
        res.cookie(OAUTH_COOKIE, state, { ...oauthCookie, maxAge: OAUTH_STATE_MS });
        redirect(res, url);
      } catch (error) {
        failLogin(res, error);
      }
    },

    async callback(req: Request, res: Reply<'googleCallback'>) {
      res.clearCookie(OAUTH_COOKIE, oauthCookie);
      try {
        if (req.query.error) throw new LoginError('cancelled');
        const token = await auth.finish({
          code: queryText(req.query.code),
          state: queryText(req.query.state),
          boundState: readCookie(req, OAUTH_COOKIE),
        });
        res.cookie(SESSION_COOKIE, token, { ...sessionCookie, maxAge: SESSION_MAX_MS });
        redirect(res, '/');
      } catch (error) {
        failLogin(res, error);
      }
    },

    show(_req: Request, res: Reply<'getSession'>) {
      const { user } = res.locals;
      res.json(ok({ ...user, isAdmin: isAdmin(user.email) }));
    },

    logout(_req: Request, res: Reply<'deleteSession'>) {
      auth.logout(res.locals.sessionToken);
      res.clearCookie(SESSION_COOKIE, sessionCookie);
      res.status(204).end();
    },

    logoutAll(_req: Request, res: Reply<'deleteAllSessions'>) {
      auth.logoutAll(res.locals.user.id);
      res.clearCookie(SESSION_COOKIE, sessionCookie);
      res.status(204).end();
    },
  };
}
