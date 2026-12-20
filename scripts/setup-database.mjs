import {MongoClient} from 'mongodb';
try{process.loadEnvFile('.env.local')}catch{}
if(!process.env.MONGODB_URI)throw Error('Set MONGODB_URI in the server environment first.');
const client=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000});
try{
 await client.connect();const db=client.db(process.env.MONGODB_DATABASE||'nahjul_balagha');
 await db.collection('study_records').createIndex({uid:1,key:1},{unique:true,name:'account_study_keys'});
 console.log('Account study index is ready.');
}catch{console.error('Could not initialize the account study index. Check database access.');process.exitCode=1}finally{await client.close()}
