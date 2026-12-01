import {bearerValido} from "@/lib/http/bearer";
import {runPeriodAutomation} from "@/lib/period-automation";
export const runtime="nodejs",dynamic="force-dynamic",maxDuration=60;
export async function GET(request:Request){
  const secret=process.env.CRON_SECRET;if(!secret)return Response.json({ok:false},{status:503});
  if(!bearerValido(request.headers.get("authorization"),secret))return Response.json({ok:false},{status:401});
  const results=await runPeriodAutomation();return Response.json({ok:results.every(r=>!r.error),results});
}
