// app/api/r2-upload/route.ts
// Generates a presigned URL so the browser can upload directly to Cloudflare R2.
// The file never touches Vercel, so there's no size limit.

import { NextRequest, NextResponse } from 'next/server'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const R2 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT!,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
})

const BUCKET_NAME = process.env.R2_BUCKET_NAME!

export async function POST(req: NextRequest) {
  try {
    const { fileName, deckName, contentType } = await req.json()

    if (!fileName || !deckName) {
      return NextResponse.json(
        { error: 'Missing required fields: fileName, deckName' },
        { status: 400 }
      )
    }

    // Create a unique file key so files never overwrite each other
    const fileKey = `${Date.now()}-${deckName.replace(/\s/g, '-').toLowerCase()}-${fileName}`

    // Generate a presigned URL valid for 1 hour — plenty of time for large uploads
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      ContentType: contentType || 'application/octet-stream',
    })

    const presignedUrl = await getSignedUrl(R2, command, { expiresIn: 3600 })

    // The public download URL users will use to download the deck
    const publicUrl = `${process.env.R2_PUBLIC_URL}/${fileKey}`

    return NextResponse.json({ presignedUrl, publicUrl, fileKey })
  } catch (err: any) {
    console.error('R2 presign error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
