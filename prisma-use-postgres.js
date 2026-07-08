const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const schemaPath = path.join(__dirname, 'prisma', 'schema.prisma');
let schema = fs.readFileSync(schemaPath, 'utf8');

if (schema.includes('provider = "sqlite"')) {
  console.log('🔄 Switching Prisma provider to postgresql for production...');
  schema = schema.replace('provider = "sqlite"', 'provider = "postgresql"');
  fs.writeFileSync(schemaPath, schema, 'utf8');
  
  console.log('📦 Re-generating Prisma Client for postgresql...');
  try {
    execSync('npx prisma generate', { stdio: 'inherit' });
    console.log('✅ Prisma Client generated successfully for postgresql.');
  } catch (error) {
    console.error('❌ Failed to generate Prisma Client:', error);
    process.exit(1);
  }
} else {
  console.log('✅ Prisma provider is already set to postgresql.');
}
