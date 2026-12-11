interface Props {
  buyer: string
  port: string
  no: string
  date: string
}

export default function DocMeta({ buyer, port, no, date }: Props) {
  return (
    <div className="meta">
      <div><span>Buyer</span>{buyer}</div>
      <div><span>Tujuan</span>{port}</div>
      <div><span>Nomor</span>{no}</div>
      <div><span>Tanggal</span>{date}</div>
    </div>
  )
}