'use server';
import { revalidatePath } from "next/cache";
import db from "../../prisma/db";
import { getServerSession } from "next-auth";
import { options } from "@/app/api/auth/[...nextauth]/options";
import { redirect } from "next/navigation";

import bcrypt from 'bcrypt';
export async function incrementThumbsUp(post) {

    // await new Promise((resolve) => setTimeout( resolve, 3500))

    await db.post.update({
        where: {
            id: post.id
        },
        data: {
            likes: {
                increment: 1
            }
        }
    })

    revalidatePath('/')
    revalidatePath(`/${post.slug}`)
}

export async function postComment(post, formData) {
    // const author = await db.user.findFirst({
    //     where: {
    //         username: 'anabeatriz_dev'
    //     }
    // })

    const session = await getServerSession(options)

    await db.comment.create({
        data: {
            text: formData.get('text'),
            authorId: session.user.id,
            postId: post.id
        }
    })

    revalidatePath('/')
    revalidatePath(`/${post.slug}`)
}

export async function postReply(parent, formData) {
    // const author = await db.user.findFirst({
    //     where: {
    //         username: 'anabeatriz_dev'
    //     }
    // })

    const session = await getServerSession(options)


    const post = await db.post.findFirst({
        where: {
            id: parent.postId
        }
    })

    await db.comment.create({
        data: {
            text: formData.get('text'),
            authorId: session.user.id,
            postId: post.id,
            parentId: parent.parentId ?? parent.id
        }
    })
    revalidatePath(`/${post.slug}`)
}

export async function createUser(formData) {
    // Extraia os valores ANTES do try/catch para debug
    const name = formData.get('name')
    const email = formData.get('email')
    const password = formData.get('password') // Senha RAW

    // 🚩 PONTO DE DEBUG: Verifique se a senha bruta chegou
    console.log('Senha bruta coletada:', password)

    // if (!password) {
    //     // Se a senha estiver vazia, lance um erro antes de hashear/salvar
    //     console.log('Falha: Senha não pode ser nula ou vazia.')
    //     // Você pode retornar um objeto de erro para o formulário se quiser
    //     return { error: 'O campo senha é obrigatório.' }
    // }
    try {
        console.log('Iniciando cadastro de usuario')

        const hashedPassword = await bcrypt.hash(password, 10)

        await db.user.create({
            data: {
                name: name,
                email: email,
                password: hashedPassword
            }
        })

        console.log('Cadastro finalizado')
    } catch (error) {
        console.log('Falha ao criar usuario =>', error)
        return
    }

    redirect('/signin')
}