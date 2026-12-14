export const dynamic='force-dynamic';
export async function GET(){return Response.json({ufcSource:'UFCalendar public calendar',boxingSource:'Open Boxing public title-bout API',feedStatus:'/api/fights',roundFeed:process.env.CITO_API_KEY?'UFC live feed configured':'not connected',discordConfigured:false})}
