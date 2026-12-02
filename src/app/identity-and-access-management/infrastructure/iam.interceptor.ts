import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export const TOKEN_STORAGE_KEY = 'kidtrack.token';
export const USER_STORAGE_KEY = 'kidtrack.user';
export const SESSION_EXPIRED_PARAM = 'sessionExpired';

const SIGN_IN_PATH = '/identity-and-access-management/sign-in';

/**
 * Clears the stored session and reloads the app on the sign-in page with a
 * "session expired" notice. A full navigation is used so every store starts clean.
 */
function endExpiredSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  if (window.location.pathname.startsWith(SIGN_IN_PATH)) return;
  const redirect = window.location.pathname + window.location.search;
  const params = new URLSearchParams({ [SESSION_EXPIRED_PARAM]: 'true', redirect });
  window.location.assign(`${SIGN_IN_PATH}?${params.toString()}`);
}

/**
 * IAM HTTP interceptor.
 * Attaches the bearer token (if present) to every request sent to the KidTrack API.
 * When the API answers 401 to an authenticated request, the token has expired or is no
 * longer valid: the session is closed and the user is sent to sign in again.
 * Third-party calls (OpenRouteService, PayPal) are left untouched.
 */
export const iamInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!token || !req.url.startsWith(environment.apiBaseUrl)) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) endExpiredSession();
      return throwError(() => error);
    }),
  );
};
