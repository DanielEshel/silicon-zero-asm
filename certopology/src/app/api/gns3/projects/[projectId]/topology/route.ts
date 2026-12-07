import { NextRequest, NextResponse } from 'next/server';
import {
  buildGns3BaseUrl,
  isValidGns3ProjectId,
  mapGns3DataToTopologyGraph,
  parseGns3ConnectionParams,
  type Gns3LinkRaw,
  type Gns3NodeRaw,
  type Gns3ProjectRaw,
} from '@/lib/emulator/gns3-adapter';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await context.params;

  if (!isValidGns3ProjectId(projectId)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid GNS3 projectId format' },
      { status: 200 }
    );
  }

  const parsed = parseGns3ConnectionParams(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, error: parsed.error },
      { status: 200 }
    );
  }

  const baseUrl = buildGns3BaseUrl(parsed.params);
  const encodedId = encodeURIComponent(projectId);

  try {
    const [projectRes, nodesRes, linksRes] = await Promise.all([
      fetch(`${baseUrl}/v2/projects/${encodedId}`, {
        method: 'GET',
        signal: AbortSignal.timeout(3500),
        headers: { Accept: 'application/json' },
      }),
      fetch(`${baseUrl}/v2/projects/${encodedId}/nodes`, {
        method: 'GET',
        signal: AbortSignal.timeout(3500),
        headers: { Accept: 'application/json' },
      }),
      fetch(`${baseUrl}/v2/projects/${encodedId}/links`, {
        method: 'GET',
        signal: AbortSignal.timeout(3500),
        headers: { Accept: 'application/json' },
      }),
    ]);

    if (!nodesRes.ok || !linksRes.ok) {
      const failedRes = !nodesRes.ok ? nodesRes : linksRes;
      return NextResponse.json(
        {
          ok: false,
          error: `GNS3 server returned HTTP ${failedRes.status} ${failedRes.statusText}`,
        },
        { status: 200 }
      );
    }

    const projectData = projectRes.ok
      ? ((await projectRes.json()) as Gns3ProjectRaw)
      : null;
    const rawNodes = (await nodesRes.json()) as Gns3NodeRaw[];
    const rawLinks = (await linksRes.json()) as Gns3LinkRaw[];

    const topology = mapGns3DataToTopologyGraph(
      projectId,
      projectData?.name ?? `GNS3 Project ${projectId}`,
      Array.isArray(rawNodes) ? rawNodes : [],
      Array.isArray(rawLinks) ? rawLinks : []
    );

    return NextResponse.json({ ok: true, topology }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to fetch GNS3 project topology',
      },
      { status: 200 }
    );
  }
}
