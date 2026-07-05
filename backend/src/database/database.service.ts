import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class DatabaseService  extends PrismaClient implements OnModuleInit, OnModuleDestroy{
    constructor() {
        // create a PostgreSQL pool

        const pool = new Pool({
            connectionString : process.env.DATABASE_URL
        });


        // create a prisma adapter for PostgreSQL
        const adapter = new PrismaPg(pool);


        // initialize the prisma client with the adapter
        super({adapter});
    }
    
    async onModuleInit() {
        await this.$connect();
    }
    
    async onModuleDestroy() {
        await this.$disconnect();
    }
}
