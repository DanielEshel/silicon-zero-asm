import { NextRequest, NextResponse } from 'next/server';
import {
  buildGns3BaseUrl,
  parseGns3ConnectionParams,
} from '@/lib/emulator/gns3-adapter';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const parsed = parseGns3ConnectionParams(request.nextUrl.searchParams);
  const { host, port } = parsed.params;

  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, host, port, error: parsed.error },
      { status: 200 }
    );
  }

  const baseUrl = buildGns3BaseUrl(parsed.params);

  try {
    const response = await fetch(`${baseUrl}/v2/version`, {
      method: 'GET',
      signal: AbortSignal.timeout(3500),
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          ok: false,
          host,
          port,
          error: `GNS3 server returned HTTP ${response.status} ${response.statusText}`,
        },
        { status: 200 }
      );
    }

    const data = (await response.json()) as { version?: string };
    return NextResponse.json(
      {
        ok: true,
        version: data.version ?? 'unknown',
        host,
        port,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        host,
        port,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to reach local GNS3 server',
      },
      { status: 200 }
    );
  }
}
