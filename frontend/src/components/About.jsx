// About: the owner's own paragraphs, without the cards and tag pills beside them.
export default function About() {
  return (
    <section id="about" className="px-5 sm:px-8 py-16 sm:py-20 border-t border-rule">
      <div className="max-w-[68rem] mx-auto grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-12 gap-y-6">
        <h2 className="font-cond font-semibold text-[2.4rem] leading-none tracking-tight">About</h2>
        <div className="space-y-5 max-w-[62ch]">
          <p>
            I am a first-generation college graduate: I finished my B.S. in computer science at Washington State
            University in December 2026. Most of what I have built is deployed and used by real people, not left as a class project: 3D web
            experiences in Three.js, full-stack applications, and native iOS apps with Face ID and push notifications.
          </p>
          <p>
            On the web I work in full-stack React, interactive 3D, and the DevOps that keeps it running: Docker,
            Cloudflare Tunnels, blue-green deployments and zero-downtime pipelines. On the phone I build native Swift
            apps with SwiftUI, APNs and biometric sign-in.
          </p>
          <p>
            In CPT S 440 I did applied ML research on retrieval-augmented generation for academic advising. Outside of
            school, my family runs a cabinet shop, and I am its IT and software lead.
          </p>
        </div>
      </div>
    </section>
  )
}
