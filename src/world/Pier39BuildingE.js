import plan from './Pier39EntrancePlan.json';

const start=plan.buildingE[4],end=plan.buildingE[3];
const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
const tx=(end[0]-start[0])/length,tz=(end[1]-start[1])/length;
export const buildingEPoint=(u,d)=>[start[0]+u*tx-d*tz,start[1]+u*tz+d*tx];
export const buildingEFrontage=length;
