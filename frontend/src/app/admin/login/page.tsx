'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Shield, Mail, Lock, AlertCircle, ArrowLeft } from 'lucide-react'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { Input } from '@/components/common/input/Input'
import { Button } from '@/components/common/button/Button'
import styles from './loginAdmin.module.css'

export default function AdminLoginPage() {
  const { login } = useAdminAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro(null)
    setCarregando(true)

    try {
      await login({ email, senha })
    } catch (err: any) {
      setErro(err?.response?.data?.message || 'Credenciais inválidas de administrador.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <Image
            src="/images/logo2.png"
            alt="Domus"
            width={240}
            height={60}
            priority
            className={styles.logoImg}
          />
          <span className={styles.badgeMaster}>
            <Shield size={13} className={styles.badgeIcon} strokeWidth={2.5} />
            Gestão da Plataforma · Admin Master
          </span>
          <p className={styles.subtitulo}>
            Acesso exclusivo para governança de instâncias e monitoramento
          </p>
        </div>

        {erro && (
          <div className={styles.caixaErro} role="alert">
            <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <Input
            id="admin-email"
            type="email"
            label="E-MAIL DE ADMINISTRADOR"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@domus.com"
            leftIcon={<Mail size={18} />}
          />

          <Input
            id="admin-senha"
            type="password"
            label="SENHA"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="••••••••"
            leftIcon={<Lock size={18} />}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={carregando}
            disabled={carregando}
            style={{ width: '100%', marginTop: '4px' }}
          >
            Acessar Painel Admin
          </Button>

          <div className={styles.rodapeLinks}>
            <Link href="/login" className={styles.linkVoltar}>
              <ArrowLeft size={14} />
              Voltar ao login da igreja
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
