const crypto=require('node:crypto');
const PROJECT='ordinium-7e14f';
const COLLECTIONS='homTools professionalGoals loyaltySettings rewardBalances rewardItems trailSettings milestones loyaltyStaffAccess loyaltyPoints9014 loyaltyClosed9014 milestoneRedemptions relationships coupons customers categories auditEvents bookingLocks services professionals availability notificationPreferences policies commissionRates commissionEntries commissionPayments quickLimits bookingRequests feedback'.split(' ');
function validId(id){return typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id)}
function authorize(project,auth,admin){return project===PROJECT&&!!auth?.uid&&auth.token?.email_verified===true&&admin===true;}
function eligible(root,sub,marker){return !!root&&sub?.status==='inactive'&&!!marker;}
function fingerprint(docs){return crypto.createHash('sha256').update(JSON.stringify(docs.map(d=>[d.ref.path,d.updateTime.seconds,d.updateTime.nanoseconds]).sort((a,b)=>a[0].localeCompare(b[0])))).digest('hex');}
module.exports={PROJECT,COLLECTIONS,validId,authorize,eligible,fingerprint};
