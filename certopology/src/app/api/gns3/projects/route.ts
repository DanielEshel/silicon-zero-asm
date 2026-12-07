import { NextRequest, NextResponse } from 'next/server';
import {
  buildGns3BaseUrl,
  parseGns3ConnectionParams,
  type Gns3ProjectRaw,
} from '@/lib/emulator/gns3-adapter';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const parsed = parseGns3ConnectionParams(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, projects: [], error: parsed.error },
      { status: 200 }
    );
  }

  const baseUrl = buildGns3BaseUrl(parsed.params);

  try {
    const response = await fetch(`${baseUrl}/v2/projects`, {
      method: 'GET',
      signal: AbortSignal.timeout(3500),
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          ok: false,
          projects: [],
          error: `GNS3 server returned HTTP ${response.status} ${response.statusText}`,
        },
        { status: 200 }
      );
    }

    const rawProjects = (await response.json()) as Gns3ProjectRaw[];
    const projects = Array.isArray(rawProjects)
      ? rawProjects.map((p) => ({
          project_id: p.project_id,
          name: p.name,
          status: p.status ?? 'closed',
          path: p.path,
        }))
      : [];

    return NextResponse.json({ ok: true, projects }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        projects: [],
        error:
          err instanceof Error
            ? err.message
            : 'Unable to list GNS3 projects',
      },
      { status: 200 }
    );
  }
}
