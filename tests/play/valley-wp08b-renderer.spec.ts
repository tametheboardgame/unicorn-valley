import { expect, test } from '@playwright/test';
import { waitForNamedObject } from '../support/browserDiagnostics';

// Exercise the two browser capability results in isolated pages. Use real
// contexts and the production game. Ordinary play tests have no overrides.
for (const caveat of [true, false]) {
  test(
    caveat
      ? 'a major WebGL caveat selects Canvas on the Beach'
      : 'the Beach keeps WebGL when the browser accepts it',
    async ({ page }) => {
      await page.addInitScript((rejectSlowContext) => {
        const observed = { probes: [] as string[], accepted: false };
        Object.assign(window, { beachRendererCheck: observed });
        HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
          apply(native, canvas, args) {
            const [kind, options] = args;
            if (
              (kind === 'webgl' || kind === 'experimental-webgl') &&
              options?.failIfMajorPerformanceCaveat
            ) {
              observed.probes.push(kind);
              if (rejectSlowContext) return null;
              // Exercise the accelerated path even on a machine with software GL.
              const context = Reflect.apply(native, canvas, [
                kind,
                { ...options, failIfMajorPerformanceCaveat: false },
              ]);
              observed.accepted = Boolean(context);
              return context;
            }
            return Reflect.apply(native, canvas, args);
          },
        });
      }, caveat);
      await page.goto('/?diagnostics=1&scene=beach');
      await waitForNamedObject(page, 'StarlightBeachScene', 'beach-boardwalk-network');
      const result = await page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('#game-container canvas');
        const observed = (
          window as Window & { beachRendererCheck?: { probes: string[]; accepted: boolean } }
        ).beachRendererCheck;
        if (!canvas || !observed) throw new Error('Missing renderer evidence');
        return {
          ...observed,
          canvas2D: Boolean(canvas.getContext('2d')),
          webgl: Boolean(canvas.getContext('webgl')),
        };
      });
      expect(result.probes).toEqual(caveat ? ['webgl', 'experimental-webgl'] : ['webgl']);
      expect(result.accepted).toBe(!caveat);
      expect(result.canvas2D).toBe(caveat);
      expect(result.webgl).toBe(!caveat);
    },
  );
}
