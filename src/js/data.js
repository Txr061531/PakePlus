/* 题库：安徽冶金科技职业学院 2026-2027学年第一学期《网络运行与维护》A卷
 * 24级信息安全技术应用[3]1班  出卷人：于晨  满分100分 / 120分钟
 * 答案与解析完全取自同卷《答案》文档，可在此基础上继续扩充 B 卷。
 */
window.EXAM_PAPER = {
  meta: {
    id: "nrm-2026a",
    title: "网络运行与维护",
    subtitle: "2026-2027学年第一学期期末考试（A卷）",
    school: "安徽冶金科技职业学院",
    course: "网络运行与维护",
    major: "24级 信息安全技术应用[3]1班",
    author: "于晨",
    examType: "闭卷",
    fullScore: 100,
    durationMin: 120,
    passScore: 60
  },
  sections: [
    {
      id: "s1",
      title: "第一题  填空题",
      desc: "共10题，每题1分，满分10分",
      type: "fill",
      score: 1,
      questions: [
        {
          id: "q1", no: 1,
          stem: "VMware Workstation虚拟机网络连接模式中，______模式使得虚拟机像网络中一台独立的物理计算机一样，可以直接访问外部网络。",
          answers: ["桥接", "桥接模式", "bridged", "bridged模式", "桥接模式bridged"],
          explanation: "桥接（Bridged）模式下，虚拟机通过虚拟网卡桥接到主机的物理网卡，与主机处于同一物理网络中，拥有独立的IP地址，可直接访问外部网络；而NAT模式通过主机共享地址上网，仅主机模式只能与主机通信。"
        },
        {
          id: "q2", no: 2,
          stem: "Windows Server 2016中，打开“高级安全Windows防火墙”管理控制台的运行命令是______。",
          answers: ["wf.msc", "wf", "高级安全windows防火墙"],
          explanation: "在运行对话框（Win+R）中输入wf.msc即可打开“高级安全Windows防火墙”管理控制台；该控制台集成了入站规则、出站规则、连接安全规则和监视功能。"
        },
        {
          id: "q3", no: 3,
          stem: "在Windows系统中，EFS的中文全称是______。",
          answers: ["加密文件系统", "efs", "encryptingfilesystem", "加密文件系统efs"],
          explanation: "EFS（Encrypting File System）即加密文件系统，是Windows提供的一种基于NTFS文件系统的文件级加密技术，用于保护文件数据的安全。"
        },
        {
          id: "q4", no: 4,
          stem: "本地安全策略中，“密码必须符合复杂性要求”默认状态为______。",
          answers: ["已启用", "启用", "enabled", "已开启"],
          explanation: "Windows Server 2016的本地安全策略中，“密码必须符合复杂性要求”默认状态为“已启用”，即要求密码必须同时包含大写字母、小写字母、数字和特殊符号中的三类以上字符。"
        },
        {
          id: "q5", no: 5,
          stem: "DHCP服务的主要作用是为客户端自动分配______地址及相关TCP/IP参数。",
          answers: ["ip", "ip地址"],
          explanation: "DHCP（动态主机配置协议）能够为网络中的客户端自动分配IP地址、子网掩码、默认网关、DNS服务器地址等TCP/IP参数，实现网络参数的集中管理。"
        },
        {
          id: "q6", no: 6,
          stem: "DNS服务主要用于将域名解析为对应的______地址。",
          answers: ["ip", "ip地址"],
          explanation: "DNS（域名系统）的核心功能是进行域名与IP地址之间的相互解析：将用户输入的域名（如www.example.com）解析为对应的IP地址，便于计算机建立连接。"
        },
        {
          id: "q7", no: 7,
          stem: "活动目录的英文缩写为______，是Windows Server中用于集中管理网络资源的目录服务。",
          answers: ["ad", "活动目录", "activedirectory"],
          explanation: "活动目录（Active Directory，缩写AD）是Windows Server中的目录服务，用于集中管理域中的用户、计算机、组等网络资源，实现统一身份认证与授权。"
        },
        {
          id: "q8", no: 8,
          stem: "Windows防火墙规则中，______规则控制从外部网络访问本机的连接。",
          answers: ["入站", "入站规则", "inbound"],
          explanation: "入站规则用于控制外部网络发往本机的连接和数据包；出站规则则控制本机主动发往外部的连接。两者共同构成防火墙的访问控制体系。"
        },
        {
          id: "q9", no: 9,
          stem: "账户锁定阈值设置为0次无效登录，表示账户______被锁定。",
          answers: ["永远不会", "永不", "不会", "永远不会被锁定", "不会锁定"],
          explanation: "账户锁定阈值表示允许的最大无效登录次数，设置为0表示禁用账户锁定功能，账户永远不会因输错密码而被锁定。"
        },
        {
          id: "q10", no: 10,
          stem: "IIS是Windows Server中用于提供______和FTP等Web服务的组件。",
          answers: ["web", "网站", "web服务", "web网站"],
          explanation: "IIS（Internet Information Services，Internet信息服务）是Windows Server自带的Web服务组件，主要用于提供Web（HTTP/HTTPS网站）服务和FTP（文件传输）服务。"
        }
      ]
    },
    {
      id: "s2",
      title: "第二题  单项选择题",
      desc: "共20题，每题1分，满分20分",
      type: "single",
      score: 1,
      questions: [
        { id: "q11", no: 1, stem: "下列哪种VMware网络模式下，虚拟机与主机处于相同的物理网络中？",
          options: ["NAT模式", "桥接模式", "仅主机模式", "自定义模式"], answer: "B",
          explanation: "桥接模式下虚拟机与主机连接在同一物理网络上，可获取与主机同网段的IP地址，相当于网络中一台独立的物理计算机。" },
        { id: "q12", no: 2, stem: "Windows Server 2016中，“高级安全Windows防火墙”不支持以下哪种配置？",
          options: ["入站规则", "出站规则", "连接安全规则", "路由规则"], answer: "D",
          explanation: "高级安全Windows防火墙支持入站规则、出站规则和连接安全规则（IPsec）的配置，不支持路由规则；路由功能由“路由和远程访问”服务提供。" },
        { id: "q13", no: 3, stem: "EFS加密文件系统使用的加密算法基于哪种密钥体系？",
          options: ["对称密钥", "公钥（非对称）密钥", "哈希算法", "MAC算法"], answer: "B",
          explanation: "EFS采用公钥（非对称）加密体系：系统为每个用户生成公钥/私钥对，用对称密钥（FEK）加密文件内容，再用用户公钥加密该对称密钥，私钥用于解密，因此其密钥体系基于非对称（公钥）加密。" },
        { id: "q14", no: 4, stem: "本地安全策略中，密码最长使用期限默认设置为多少天？",
          options: ["30天", "42天", "60天", "永不过期"], answer: "B",
          explanation: "Windows Server 2016本地安全策略中，“密码最长使用期限”默认值为42天，超过期限后系统会提示用户修改密码。" },
        { id: "q15", no: 5, stem: "下列哪个不是Windows账户锁定策略的设置项？",
          options: ["账户锁定时间", "账户锁定阈值", "重置账户锁定计数器", "密码最短使用期限"], answer: "D",
          explanation: "账户锁定策略包括：账户锁定时间、账户锁定阈值、重置账户锁定计数器；而“密码最短使用期限”属于密码策略，不属于账户锁定策略。" },
        { id: "q16", no: 6, stem: "DHCP客户端获取IP地址的默认租约时间在Windows Server中是多少天？",
          options: ["1天", "3天", "8天", "30天"], answer: "C",
          explanation: "Windows Server中DHCP作用域的默认租约时间为8天，租约到期前客户端会自动续租。" },
        { id: "q17", no: 7, stem: "DNS服务默认使用的端口号是？",
          options: ["TCP 21", "TCP 25", "UDP 53", "TCP 80"], answer: "C",
          explanation: "DNS默认使用53号端口，主要使用UDP 53进行域名查询，在区域传送等场景下使用TCP 53。" },
        { id: "q18", no: 8, stem: "Active Directory中，域控制器的英文缩写是？",
          options: ["DC", "AD", "DNS", "DHCP"], answer: "A",
          explanation: "域控制器（Domain Controller）英文缩写为DC，是运行Active Directory域服务、存储目录数据并负责身份验证的服务器。" },
        { id: "q19", no: 9, stem: "Windows防火墙中，要阻止某个特定端口的入站连接，应在新建规则向导中选择哪种规则类型？",
          options: ["程序", "端口", "预定义", "自定义"], answer: "B",
          explanation: "新建入站规则向导提供“程序”“端口”“预定义”“自定义”四种类型，针对特定端口应选择“端口”类型，再指定协议（TCP/UDP）和端口号。" },
        { id: "q20", no: 10, stem: "IIS服务默认使用的HTTP端口号是？",
          options: ["80", "443", "21", "8080"], answer: "A",
          explanation: "IIS中Web站点默认使用HTTP端口80（HTTPS默认使用443），FTP服务默认使用21端口。" },
        { id: "q21", no: 11, stem: "下列哪种文件系统才支持EFS加密？",
          options: ["FAT32", "NTFS", "exFAT", "FAT16"], answer: "B",
          explanation: "EFS加密文件系统仅支持NTFS分区，FAT32、FAT16、exFAT等文件系统不支持EFS加密。" },
        { id: "q22", no: 12, stem: "在Windows防火墙中，“阻止连接”规则的优先级与“允许连接”规则相比？",
          options: ["允许规则优先", "阻止规则优先", "同等优先级", "按规则创建顺序决定"], answer: "B",
          explanation: "Windows防火墙中“阻止”操作的优先级高于“允许”，当存在冲突规则时，默认按“阻止”处理，以确保安全。" },
        { id: "q23", no: 13, stem: "本地安全策略控制台的运行命令是？",
          options: ["secpol.msc", "gpedit.msc", "services.msc", "mmc.exe"], answer: "A",
          explanation: "secpol.msc用于打开“本地安全策略”控制台；gpedit.msc打开组策略编辑器，services.msc打开服务管理器。" },
        { id: "q24", no: 14, stem: "DHCP服务器配置中，“排除范围”的作用是？",
          options: ["保留IP地址不分配给任何客户端", "将IP地址保留给特定MAC地址", "限制客户端数量", "设置租约时间"], answer: "A",
          explanation: "排除范围用于从作用域中排除一部分IP地址，这些地址不参与自动分配（例如保留给服务器等静态设备使用）；“保留”才是将IP固定给特定MAC地址的功能。" },
        { id: "q25", no: 15, stem: "下列哪个不是Windows Server 2016服务器角色？",
          options: ["Active Directory域服务", "DHCP服务器", "DNS服务器", "Windows更新服务"], answer: "D",
          explanation: "Active Directory域服务、DHCP服务器、DNS服务器都是可通过“添加角色和功能”向导安装的服务器角色；Windows更新（Windows Update）属于系统更新功能，不是服务器角色。" },
        { id: "q26", no: 16, stem: "VMware中，快照（Snapshot）的主要作用是？",
          options: ["备份虚拟机文件", "保存虚拟机当前状态以便恢复", "压缩虚拟机磁盘", "迁移虚拟机"], answer: "B",
          explanation: "快照用于保存虚拟机在某一时刻的完整运行状态（包括磁盘、内存等），当系统出现问题时可恢复到该快照状态；它不是文件备份或磁盘压缩工具。" },
        { id: "q27", no: 17, stem: "Windows系统安全审计中，要记录账户登录成功事件，应审核哪种策略？",
          options: ["策略更改", "登录事件", "对象访问", "特权使用"], answer: "B",
          explanation: "“登录事件”审核策略用于记录用户登录和注销的成功/失败事件；要记录账户登录成功事件，应启用“登录事件”的“成功”审核。" },
        { id: "q28", no: 18, stem: "NTFS文件系统中，加密后的文件名颜色显示为？",
          options: ["红色", "绿色", "蓝色", "黑色"], answer: "B",
          explanation: "在资源管理器中，EFS加密的文件和文件夹名称显示为绿色，压缩后的文件显示为蓝色，便于用户直观识别。" },
        { id: "q29", no: 19, stem: "下列关于Windows防火墙配置文件的说法，错误的是？",
          options: ["域配置文件用于域环境", "专用配置文件用于家庭网络", "公用配置文件用于公共网络", "一台计算机同时只能激活一个配置文件"], answer: "D",
          explanation: "Windows防火墙有三种配置文件：域、专用、公用；一台计算机可同时激活多个配置文件（例如同时连接域网络和公用网络时，两个配置文件均处于活动状态），故D说法错误。" },
        { id: "q30", no: 20, stem: "在添加角色和功能向导中，安装DHCP角色后还需要完成什么才能使服务生效？",
          options: ["重启计算机", "完成DHCP配置向导（授权和作用域创建）", "安装DNS角色", "加入域"], answer: "B",
          explanation: "安装DHCP服务器角色后，还需要在DHCP控制台中对服务器进行授权，并创建作用域（地址池、排除范围、租约期等），DHCP服务才能真正为客户端分配地址。" }
      ]
    },
    {
      id: "s3",
      title: "第三题  判断题",
      desc: "共10题，每题1分，满分10分",
      type: "judge",
      score: 1,
      questions: [
        { id: "q31", no: 1, stem: "VMware的NAT模式下，虚拟机可以被外部网络直接访问。", answer: "×",
          explanation: "NAT模式下，虚拟机通过主机的IP地址和端口转换访问外部网络，外部网络无法直接访问虚拟机（除非配置端口映射）；可直接被外部访问的是桥接模式。" },
        { id: "q32", no: 2, stem: "Windows防火墙默认开启时，阻止所有入站连接但允许所有出站连接。", answer: "×",
          explanation: "Windows防火墙默认策略是“阻止与规则不匹配的入站连接”“允许与规则不匹配的出站连接”，与允许规则匹配的入站连接仍会被放行，因此“阻止所有”的表述不准确。" },
        { id: "q33", no: 3, stem: "EFS加密的文件在同一台计算机上换一个用户登录后就无法打开。", answer: "√",
          explanation: "EFS加密使用加密用户的证书进行加密，其他用户（包括同一台计算机上的其他账户）因没有对应私钥而无法打开该加密文件，只有加密者本人和指定的恢复代理可以访问。" },
        { id: "q34", no: 4, stem: "密码策略中，密码长度最小值设置为0表示不强制要求密码长度。", answer: "√",
          explanation: "密码长度最小值设为0表示对密码长度不作要求（不强制设置最小长度），用户可设置任意长度的密码。" },
        { id: "q35", no: 5, stem: "DHCP服务可以为客户端自动分配IP地址、子网掩码、网关和DNS地址。", answer: "√",
          explanation: "DHCP服务器在分配租约时，除了IP地址外，还可下发子网掩码、默认网关、DNS服务器、域名等TCP/IP参数，实现客户端网络参数的自动配置。" },
        { id: "q36", no: 6, stem: "DNS只能将域名解析为IPv4地址，不支持IPv6地址。", answer: "×",
          explanation: "DNS支持IPv6地址解析，通过AAAA记录可以将域名解析为IPv6地址，因此该说法错误。" },
        { id: "q37", no: 7, stem: "本地安全策略中的账户锁定阈值为0时，账户永远不会因为密码错误被锁定。", answer: "√",
          explanation: "账户锁定阈值设为0表示禁用账户锁定功能，即账户不会因输错密码次数过多而被锁定，因此该说法正确。" },
        { id: "q38", no: 8, stem: "IIS只能提供Web服务，不能提供FTP服务。", answer: "×",
          explanation: "IIS既能提供Web（HTTP/HTTPS）服务，也能通过FTP服务角色提供文件传输服务，因此该说法错误。" },
        { id: "q39", no: 9, stem: "Windows防火墙的入站规则默认状态是阻止所有未明确允许的连接。", answer: "√",
          explanation: "Windows防火墙默认的入站行为是阻止所有与规则不匹配（即未明确允许）的入站连接，仅放行与允许规则匹配的连接，因此该说法正确。" },
        { id: "q40", no: 10, stem: "安装Active Directory域服务后，服务器会自动升级为域控制器。", answer: "×",
          explanation: "安装Active Directory域服务角色后，还需要运行Active Directory域服务配置向导（或dcpromo命令）执行提升操作，将服务器提升为域控制器，不会自动升级。" }
      ]
    },
    {
      id: "s4",
      title: "第四题  综合应用题",
      desc: "基于VMware实操截图，共12题，每题5分，满分60分",
      type: "single",
      score: 5,
      materials: [
        {
          id: "m1",
          title: "材料一",
          desc: "下图为Windows Server 2016中“高级安全Windows防火墙”及入站规则配置界面，请根据截图回答第31～34题。",
          images: [
            { src: "assets/img/1.png", caption: "图1  高级安全Windows防火墙主界面（域/专用/公用三种配置文件状态）" },
            { src: "assets/img/2.png", caption: "图2  入站规则列表（预定义规则及启用状态）" },
            { src: "assets/img/3.png", caption: "图3  新建入站规则“8080”的属性与协议、端口设置" }
          ]
        },
        {
          id: "m2",
          title: "材料二",
          desc: "下图为Windows Server 2016中“本地安全策略”的密码策略和账户锁定策略界面，请根据截图回答第35～38题。",
          images: [
            { src: "assets/img/4.png", caption: "图4  密码策略（密码长度最小值、最长使用期限等）" },
            { src: "assets/img/5.png", caption: "图5  账户锁定策略（锁定阈值、锁定时间、计数器）" }
          ]
        },
        {
          id: "m3",
          title: "材料三",
          desc: "下图为Windows Server 2016中“添加角色和功能向导”安装DHCP服务的界面，请根据截图回答第39～42题。",
          images: [
            { src: "assets/img/6.png", caption: "图6  “开始之前”页面与目标服务器 WIN-3F3AKH5J7OF" },
            { src: "assets/img/7.png", caption: "图7  “选择服务器角色”页面及DHCP所需功能提示" }
          ]
        }
      ],
      questions: [
        { id: "q41", no: 31, materialId: "m1",
          stem: "根据防火墙主界面，下列哪种配置文件下“Windows防火墙已启用”？",
          options: ["仅域配置文件", "仅专用配置文件", "仅公用配置文件", "域、专用、公用三种配置文件均已启用"], answer: "D",
          explanation: "从图1可以看出，域配置文件、专用配置文件、公用配置文件均显示“Windows防火墙已启用”，且“专用配置文件是活动的”，因此三种配置文件均已启用。" },
        { id: "q42", no: 32, materialId: "m1",
          stem: "在入站规则列表中，新建的“8080”规则的“操作”列显示为？",
          options: ["允许", "阻止", "允许如果安全", "无操作"], answer: "B",
          explanation: "从图3可以看出，新建的“8080”规则“操作”列显示为“阻止”，即该规则用于阻止对8080端口（UDP）的入站访问。" },
        { id: "q43", no: 33, materialId: "m1",
          stem: "该新建规则“8080”对应的协议和本地端口是？",
          options: ["UDP 8080", "TCP 8080", "TCP和UDP 8080", "任意协议任意端口"], answer: "A",
          explanation: "从图3可以看出，“8080”规则的“协议”列为UDP，“本地端口”列为8080，即该规则针对UDP协议8080端口。" },
        { id: "q44", no: 34, materialId: "m1",
          stem: "从入站规则列表可以看出，默认规则的“已启用”列状态大多为“是”，这说明？",
          options: ["Windows Server 2016默认启用了大量预定义规则", "这些规则是手动创建的", "防火墙处于关闭状态", "所有规则都是阻止规则"], answer: "A",
          explanation: "从图2、图3可以看出，入站规则列表中大量规则（如播放到设备、AllJoyn、BranchCache等）是系统自带的预定义规则，且“已启用”列大多为“是”，说明Windows Server 2016默认启用了大量预定义规则。" },
        { id: "q45", no: 35, materialId: "m2",
          stem: "根据密码策略截图，“密码长度最小值”当前设置为多少个字符？",
          options: ["0个字符", "6个字符", "8个字符", "12个字符"], answer: "A",
          explanation: "从图4可以看出，“密码长度最小值”当前设置为“0个字符”，表示当前未强制要求密码最小长度。" },
        { id: "q46", no: 36, materialId: "m2",
          stem: "根据密码策略截图，“密码最长使用期限”默认设置为多少天？",
          options: ["0天", "30天", "42天", "永不过期"], answer: "C",
          explanation: "从图4可以看出，“密码最长使用期限”设置为“42天”，即密码使用超过42天后必须修改。" },
        { id: "q47", no: 37, materialId: "m2",
          stem: "根据账户锁定策略截图，“账户锁定阈值”当前设置为？",
          options: ["0次无效登录", "3次无效登录", "5次无效登录", "10次无效登录"], answer: "A",
          explanation: "从图5可以看出，“账户锁定阈值”当前设置为“0次无效登录”，且“账户锁定时间”“重置账户锁定计数器”显示为“不适用”。" },
        { id: "q48", no: 38, materialId: "m2",
          stem: "当账户锁定阈值为0时，下列说法正确的是？",
          options: ["输入错误密码3次后账户锁定", "输入错误密码5次后账户锁定", "账户永远不会因密码错误被锁定", "账户自动锁定需要管理员手动解锁"], answer: "C",
          explanation: "账户锁定阈值设为0表示禁用账户锁定功能，账户永远不会因为输入错误密码而被锁定，因此C正确。" },
        { id: "q49", no: 39, materialId: "m3",
          stem: "在“选择服务器角色”页面中，要安装DHCP服务，应勾选哪个角色？",
          options: ["DNS服务器", "DHCP服务器", "Web服务器(IIS)", "Active Directory域服务"], answer: "B",
          explanation: "从图7可以看出，角色列表中已勾选“DHCP服务器”，并弹出“添加DHCP服务器所需的功能？”对话框，说明安装DHCP服务需勾选“DHCP服务器”角色。" },
        { id: "q50", no: 40, materialId: "m3",
          stem: "勾选DHCP服务器后弹出的对话框提示需要添加什么功能？",
          options: ["远程服务器管理工具和DHCP服务器工具", ".NET Framework 4.7", "Windows PowerShell", "Telnet客户端"], answer: "A",
          explanation: "从图7弹出的对话框可以看出，DHCP服务器所需的功能为“远程服务器管理工具”下的“角色管理工具”中的“DHCP服务器工具”。" },
        { id: "q51", no: 41, materialId: "m3",
          stem: "从“开始之前”页面可以看出，安装角色前管理员需要确认的事项不包括？",
          options: ["管理员账户使用强密码", "静态IP地址已配置完成", "已安装最新安全更新", "服务器已加入域"], answer: "D",
          explanation: "从图6可以看出，“开始之前”页面要求确认的事项包括：管理员账户使用强密码、静态IP地址已配置、已从Windows更新安装最新安全更新；并不包括“服务器已加入域”，因此D不是需要确认的事项。" },
        { id: "q52", no: 42, materialId: "m3",
          stem: "添加角色和功能向导中，“服务器选择”页面显示的目标服务器名称是？",
          options: ["WIN-3F3AKH5J7OF", "localhost", "DC-01", "DHCP-Server"], answer: "A",
          explanation: "从图6、图7的“目标服务器”区域可以看出，目标服务器为以WIN-开头命名的本地服务器WIN-3F3AKH5J7OF（Windows Server 2016安装后自动生成的计算机名格式为WIN-XXXXXXX）。" }
      ]
    }
  ]
};