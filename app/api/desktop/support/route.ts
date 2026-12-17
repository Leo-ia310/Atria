import {z} from 'zod';
import {authorizeDesktop,desktopGrantSchema,DesktopAuthError} from '@/lib/desktop-auth';
import {boundedJson} from '@/lib/request-json';
import {rateLimit} from '@/lib/redis/rate-limit';
import {mobileSupportSchema,saveMobileSupport} from '@/lib/mobile-support';
export const runtime='nodejs';export const dynamic='force-dynamic';
const schema=z.object({deviceId:z.guid(),auth:desktopGrantSchema,report:mobileSupportSchema}).strict();
export async function POST(request:Request){
  const headers={'Cache-Control':'private, no-store'};
  try{
    const b=schema.parse(await boundedJson(request,12000));
    const {user,sucursalIds}=await authorizeDesktop(b.auth,b.deviceId);
    const limit=await rateLimit('mobile-support',`${user.empresaId}:${user.id}`,10,60);
    if(!limit.permitido)return Response.json({ok:false,error:'Espera antes de enviar otra incidencia.'},{status:429,headers});
    return Response.json(await saveMobileSupport(user,b.deviceId,sucursalIds,b.report),{headers});
  }catch(error){return Response.json({ok:false,error:error instanceof DesktopAuthError?error.message:'No se pudo registrar la incidencia. Se conservará para reintentar.'},{status:error instanceof DesktopAuthError?401:400,headers});}
}
