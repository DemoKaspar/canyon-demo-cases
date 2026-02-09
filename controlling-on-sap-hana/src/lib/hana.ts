import { DataRow, FilterParams, HanaConfig } from './types';
import fs from 'fs';
import path from 'path';

export class HanaConnector {
  private config: HanaConfig | null = null;
  private isConnected = false;

  constructor(config?: HanaConfig) {
    this.config = config || null;
  }

  async connect(): Promise<void> {
    if (!this.config) {
      throw new Error('HANA configuration not provided');
    }

    // In a real implementation, you would connect to HANA here
    // For now, this is a placeholder
    console.log(`Connecting to HANA at ${this.config.host}:${this.config.port}...`);
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    this.isConnected = true;
    console.log('Connected to SAP HANA successfully');
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      console.log('Disconnecting from SAP HANA...');
      this.isConnected = false;
    }
  }

  async queryRows(filters: FilterParams): Promise<DataRow[]> {
    if (!this.isConnected && this.config) {
      await this.connect();
    }

    // In a real implementation, you would build and execute SQL queries here
    // Example SQL query structure:
    const exampleSQL = this.buildSQL(filters);
    console.log('Executing HANA SQL Query:', exampleSQL);

    // For now, throw an error since this is a stub
    throw new Error('SAP HANA connection not implemented. Please use mock mode (DATA_MODE=mock) for demo purposes.');
  }

  private buildSQL(filters: FilterParams): string {
    const schema = this.config?.schema || 'CONTROLLING';
    let sql = `
      SELECT 
        DATE_FORMAT(posting_date, 'YYYY-MM-DD') as date,
        cost_center,
        vendor,
        category,
        actual_cost_eur,
        plan_cost_eur,
        actual_qty,
        plan_qty,
        actual_price_eur,
        plan_price_eur
      FROM ${schema}.CONTROLLING_DATA
      WHERE 1=1
    `;

    const params: any[] = [];

    if (filters.from) {
      sql += ` AND posting_date >= ?`;
      params.push(filters.from);
    }

    if (filters.to) {
      sql += ` AND posting_date <= ?`;
      params.push(filters.to);
    }

    if (filters.cost_center) {
      sql += ` AND cost_center = ?`;
      params.push(filters.cost_center);
    }

    if (filters.vendor) {
      sql += ` AND vendor = ?`;
      params.push(filters.vendor);
    }

    if (filters.category) {
      sql += ` AND category = ?`;
      params.push(filters.category);
    }

    sql += ` ORDER BY posting_date, cost_center, vendor`;

    return sql;
  }
}

export class MockDataConnector {
  private data: DataRow[] | null = null;

  async queryRows(filters: FilterParams): Promise<DataRow[]> {
    if (!this.data) {
      await this.loadMockData();
    }

    return this.applyFilters(this.data!, filters);
  }

  private async loadMockData(): Promise<void> {
    try {
      const dataPath = path.join(process.cwd(), 'data', 'mock.json');
      const fileContent = fs.readFileSync(dataPath, 'utf-8');
      this.data = JSON.parse(fileContent) as DataRow[];
      console.log(`Loaded ${this.data.length} rows from mock data`);
    } catch (error) {
      console.error('Failed to load mock data:', error);
      throw new Error('Mock data file not found. Please run: npm run generate-data');
    }
  }

  private applyFilters(data: DataRow[], filters: FilterParams): DataRow[] {
    return data.filter(row => {
      if (filters.from && row.date < filters.from) return false;
      if (filters.to && row.date > filters.to) return false;
      if (filters.cost_center && row.cost_center !== filters.cost_center) return false;
      if (filters.vendor && row.vendor !== filters.vendor) return false;
      if (filters.category && row.category !== filters.category) return false;
      return true;
    });
  }
}

export function createDataConnector(): MockDataConnector | HanaConnector {
  const dataMode = process.env.DATA_MODE || 'mock';

  if (dataMode === 'hana') {
    const config: HanaConfig = {
      host: process.env.HANA_HOST || 'localhost',
      port: parseInt(process.env.HANA_PORT || '30015'),
      user: process.env.HANA_USER || '',
      password: process.env.HANA_PASSWORD || '',
      schema: process.env.HANA_SCHEMA || 'CONTROLLING',
    };

    if (!config.user || !config.password) {
      throw new Error('HANA credentials not provided. Please set HANA_USER and HANA_PASSWORD environment variables.');
    }

    return new HanaConnector(config);
  }

  return new MockDataConnector();
}

// Example HANA table schema and setup instructions
export const HANA_SCHEMA_DDL = `
-- SAP HANA Table Schema for Controlling Dashboard
-- Execute this DDL in your HANA system to create the required table

CREATE SCHEMA CONTROLLING;

CREATE TABLE CONTROLLING.CONTROLLING_DATA (
    ID BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    POSTING_DATE DATE NOT NULL,
    COST_CENTER NVARCHAR(20) NOT NULL,
    VENDOR NVARCHAR(100) NOT NULL,
    CATEGORY NVARCHAR(50) NOT NULL,
    ACTUAL_COST_EUR DECIMAL(15,2) NOT NULL,
    PLAN_COST_EUR DECIMAL(15,2) NOT NULL,
    ACTUAL_QTY INTEGER NOT NULL,
    PLAN_QTY INTEGER NOT NULL,
    ACTUAL_PRICE_EUR DECIMAL(10,2) NOT NULL,
    PLAN_PRICE_EUR DECIMAL(10,2) NOT NULL,
    CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UPDATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IDX_CONTROLLING_DATE ON CONTROLLING.CONTROLLING_DATA(POSTING_DATE);
CREATE INDEX IDX_CONTROLLING_CC ON CONTROLLING.CONTROLLING_DATA(COST_CENTER);
CREATE INDEX IDX_CONTROLLING_VENDOR ON CONTROLLING.CONTROLLING_DATA(VENDOR);
CREATE INDEX IDX_CONTROLLING_CATEGORY ON CONTROLLING.CONTROLLING_DATA(CATEGORY);

-- Example data insertion (optional)
-- You can import your actual controlling data using SQL INSERT statements
-- or use SAP Data Services, SAP Data Hub, or other ETL tools
`;

export const HANA_CONNECTION_EXAMPLE = `
-- Example Node.js connection using @sap/hana-client
-- Install: npm install @sap/hana-client

import * as hana from '@sap/hana-client';

const conn = hana.createConnection();
const connOptions = {
    host: process.env.HANA_HOST,
    port: process.env.HANA_PORT,
    uid: process.env.HANA_USER,
    pwd: process.env.HANA_PASSWORD,
    encrypt: true,
    sslValidateCertificate: false
};

conn.connect(connOptions, (err) => {
    if (err) {
        console.error('Connection failed:', err);
        return;
    }
    console.log('Connected to SAP HANA');
    
    // Execute queries...
    conn.exec(sql, params, (err, result) => {
        if (err) {
            console.error('Query failed:', err);
            return;
        }
        console.log('Query result:', result);
    });
});
`;