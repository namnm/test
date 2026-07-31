import { app } from '@/app'
import { port } from '@/config'
import { db } from '@/schema/db'

const main = async () => {
  await db.sync()
  app.listen(port, () => console.log(`listening on port ${port}`))
}

main()
