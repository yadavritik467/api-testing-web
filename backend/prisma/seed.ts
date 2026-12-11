import { HttpMethod, KeyValueScope, PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const password = await bcrypt.hash('Password@123', 10)

  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@example.com',
      phone: '9999999999',
      password,
    },
  })

  const collectionCount = await prisma.collection.count()

  if (collectionCount === 0) {
    await prisma.collection.create({
      data: {
        name: 'My Workspace',
        userId: user.id,
        folders: {
          create: [
            {
              name: 'Auth',
              requests: {
                create: [
                  {
                    name: 'Signup',
                    method: HttpMethod.POST,
                    url: 'http://localhost:4500/api/v1/srop-signup',
                    body: JSON.stringify(
                      {
                        name: 'Demo User',
                        email: 'demo@example.com',
                        number: '9999999999',
                        password: 'Password@123',
                      },
                      null,
                      2
                    ),
                    items: {
                      create: [
                        {
                          key: 'Content-Type',
                          value: 'application/json',
                          enabled: true,
                          scope: KeyValueScope.HEADER,
                        },
                      ],
                    },
                  },
                  {
                    name: 'Login',
                    method: HttpMethod.POST,
                    url: 'http://localhost:4500/api/v1/srop-login',
                    body: JSON.stringify(
                      {
                        email: 'demo@example.com',
                        password: 'Password@123',
                      },
                      null,
                      2
                    ),
                    items: {
                      create: [
                        {
                          key: 'Content-Type',
                          value: 'application/json',
                          enabled: true,
                          scope: KeyValueScope.HEADER,
                        },
                      ],
                    },
                  },
                ],
              },
            },
            {
              name: 'Collections',
              requests: {
                create: [
                  {
                    name: 'List Collections',
                    method: HttpMethod.GET,
                    url: 'http://localhost:4500/api/v1/collections',
                    items: {
                      create: [
                        {
                          key: 'limit',
                          value: '10',
                          enabled: true,
                          scope: KeyValueScope.PARAM,
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    })
  }

  const environmentCount = await prisma.environment.count()

  if (environmentCount === 0) {
    await prisma.environment.createMany({
      data: [
        { key: 'PROD_URL', value: 'https://prod.com', enabled: true },
        { key: 'DEV_URL', value: 'https://dev.com', enabled: true },
      ],
    })
  }

  console.log('Seed completed successfully')
}

main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
