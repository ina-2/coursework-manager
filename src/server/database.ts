import "server-only";
import pg, { type PoolClient, type QueryResultRow } from "pg";

const connectionString=process.env.DATABASE_URL;
if(!connectionString&&process.env.NODE_ENV==="production")throw new Error("DATABASE_URL is required");
const globalPg=globalThis as typeof globalThis&{courseworkPool?:pg.Pool};
export const pool=globalPg.courseworkPool??new pg.Pool({connectionString:connectionString??"postgresql://coursework:coursework@localhost:5432/coursework",max:Number(process.env.DATABASE_POOL_MAX??10),idleTimeoutMillis:30_000,connectionTimeoutMillis:5_000});
if(process.env.NODE_ENV!=="production")globalPg.courseworkPool=pool;
pool.on("error",(error)=>console.error("Unexpected PostgreSQL pool error",error));

export async function query<T extends QueryResultRow>(text:string,values:unknown[]=[]){return(await pool.query<T>(text,values)).rows;}
export async function withTransaction<T>(work:(client:PoolClient)=>Promise<T>){const client=await pool.connect();try{await client.query("BEGIN");const result=await work(client);await client.query("COMMIT");return result;}catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}}
