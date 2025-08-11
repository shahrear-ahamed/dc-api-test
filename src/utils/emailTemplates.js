const emailTemplates = {
	welcomeEmail: (name, department, position, email, password) => `
      <h1>Welcome to Decent Care Portal</h1>
      <p>👋 Hi ${name}</p>
      <p>Department: ${department}</p>
      <p>Position: ${position}</p>
      <p>We're glad to have you on board. Here's some information to get you started:</p>
      <ul>
        <li>Save your Password somewhere safe.</li>
        <li>If you forget your password, contact operation@decentcare.com.au or your manager.</li>
        <li>It might take one business day for the operations team to reset your password.</li>
        <li>Do not share your password with anyone.</li>
      </ul>
      <hr/>
      <h4>Your Credentials 🪪 </h4>
      <p>Email : ${email}</p>
      <p>Password :<strong> ${password}</strong></p>
      <hr/>
      <p>Login to 💻 <a href="${process.env.DECENT_CARE_PORTAL_URL}">${process.env.DECENT_CARE_PORTAL_URL}</a></p>
      <p>If you have any questions, feel free to contact your manager.</p>
      <br/>
      <p>Best Regards,</p>
      <p>Operations Team</p>
    `,
	forgetPasswordEmail: (name, resetUrl) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #333; text-align: center;">Password Reset Request</h1>
          <div style="background-color: #f8f9fa; border-radius: 5px; padding: 20px; margin: 20px 0;">
            <p style="color: #666; font-size: 16px;">Hello ${name},</p>
            <p style="color: #666; font-size: 16px;">We received a request to reset your password for your Decent Care Portal account. Click the button below to reset it:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background-color: #007bff; 
                        color: white; 
                        padding: 12px 30px; 
                        text-decoration: none; 
                        border-radius: 5px; 
                        font-weight: bold;
                        display: inline-block;">
                Reset Password
              </a>
            </div>
            
            <p style="color: #666; font-size: 14px;">This link will expire in 1 hour for security reasons.</p>
            <p style="color: #666; font-size: 14px;">If you didn't request this password reset, please ignore this email or contact support if you have concerns.</p>
          </div>
          <div style="text-align: center; margin-top: 20px; color: #999; font-size: 14px;">
            <p>Decent Care Portal</p>
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      `,
	referralToIntakeEmail: (
		participantName,
		referralSource,
		department,
		referralDate,
		profileUrl
	) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 10px; background-color: #f9f9f9;">
      <h2 style="color: #2C3E50;">🚀 New Internal Participant Referral</h2>
      <p>Hi Intake Team,</p>
      <p>A new internal referral has been submitted for review. Below are the details:</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>👤 Participant Name:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${participantName}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>🔗 Referral Source:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${referralSource}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>🏢 Department Sent From:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${department}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>📅 Referral Date:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${referralDate}</td>
        </tr>
      </table>

      <p>🔗 <a href="${profileUrl}" style="color: #007BFF; text-decoration: none; font-weight: bold;">Review Referral</a></p>

      <p>If you have any questions, please contact the Department members.</p>

      <br/>
      <p>Best Regards,</p>
      <p><strong>Decent Care</strong></p>
    </div>
  `,
	reassignToIntakeEmail: (
		participantName,
		referralSource,
		department,
		referralDate,
		profileUrl,
		assignedBy
	) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 10px; background-color: #f9f9f9;">
      <h2 style="color: #2C3E50;">🚀 New Internal Participant Referral</h2>
      <p>Hi Intake Team,</p>
      <p>A new internal referral has been submitted for review. Below are the details:</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>👤 Participant Name:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${participantName}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>🔗 Referral Source:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${referralSource}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>🏢 Department Sent From:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${department}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>📅 Referral Date:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${referralDate}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>👤 Assigned By:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${assignedBy}</td>
        </tr>
      </table>

      <p>🔗 <a href="${profileUrl}" style="color: #007BFF; text-decoration: none; font-weight: bold;">Review Referral</a></p>

      <p>If you have any questions, please contact the Department members.</p>

      <br/>
      <p>Best Regards,</p>
      <p><strong>Decent Care</strong></p>
    </div>
  `,

	referralToDepartmentEmail: (participantName, serviceRequested, referralDate, profileUrl) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 10px; background-color: #f9f9f9;">
      <h2 style="color: #2C3E50;">🚀 New Participant Referral Submitted By Intake Team</h2>
      <p>Hi ${serviceRequested} Team,</p>
      <p>A new participant referral has been submitted by the intake team. Please find the details below:</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>👤 Participant Name:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${participantName}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>📅 Submission Date:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${referralDate}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>🔗 Referral Type:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${serviceRequested}</td>
        </tr>
      </table>

      <p>Kindly review the referral and proceed with the next steps.</p>

      <p>🔗 <a href="${profileUrl}" style="color: #007BFF; text-decoration: none; font-weight: bold;">View Referral</a></p>

      <p>If you have any questions, please contact the Intake team.</p>

      <br/>
      <p>Best Regards,</p>
      <p><strong>Decent Care</strong></p>
    </div>
  `,
	reassignToDepartmentEmail: (
		assigneeName,
		_assignedBy,
		participantName,
		resubmissionDate,
		referralSentToDepartmentDate,
		profileUrl
	) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 10px; background-color: #f9f9f9;">
      <h2 style="color: #2C3E50;">🚀 Referral Reassigned During Onboarding </h2>
      <p>Dear ${assigneeName},</p>
      <p>The referral for ${participantName} has been reassigned to you during the onboarding process. Please find the details below: </p>
      
      <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>👤 Participant Name:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${participantName}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>📅 Reassignment Date:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${resubmissionDate}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>📅 Submission Date:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${resubmissionDate}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>👤 Assigned By:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${referralSentToDepartmentDate}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>👤 New Assignee:</strong></td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${assigneeName}</td>
        </tr>
      </table>

      <p>Please review the referral and take the necessary steps to ensure a smooth onboarding process.</p>

      <p>🔗 <a href="${profileUrl}" style="color: #007BFF; text-decoration: none; font-weight: bold;">View Referral</a></p>

      <p>If you have any questions, please contact with your manager or with the Intake team.</p>

      <br/>
      <p>Best Regards,</p>
      <p><strong>Decent Care</strong></p>
    </div>
  `,
	addCommentEmail: (recipientName, commenterName, date, reference, commentText, commentLink) => `
  <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 10px; background-color: #f9f9f9;">
    <h2 style="color: #2C3E50;">💬 You’ve been mentioned in a comment</h2>
    <p>Dear ${recipientName},</p>
    <p>You have been mentioned in a comment within the referral system. Please find the details below:</p>
    
    <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>🗣️ Comment By:</strong></td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${commenterName}</td>
      </tr>
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>📅 Date:</strong></td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${date}</td>
      </tr>
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>🔖 Reference:</strong></td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${reference}</td>
      </tr>
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;"><strong>💬 Comment:</strong></td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">“${commentText}”</td>
      </tr>
    </table>
    
    <p>🔗 <a href="${commentLink}" style="color: #007BFF; text-decoration: none; font-weight: bold;">View Comment</a></p>
    
    <br/>
    <p>Best Regards,</p>
    <p><strong>Decent Care</strong></p>
  </div>
`,
	replyCommentEmail: (repliedBy, repliedComment, comment, url) => `
    <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 10px; background-color: #f9f9f9;">
      <h2 style="color: #2C3E50;">💬 ${repliedBy} has replied on your comment</h2>
      <p><strong>${repliedBy}</strong> replied:</p>
      <blockquote style="background: #f9f9f9; padding: 15px; border-left: 4px solid #4CAF50; margin: 10px 0;">
        ${repliedComment}
      </blockquote>
      <p>On the following comment:</p>
      <blockquote style="background: #f1f1f1; padding: 15px; border-left: 4px solid #2196F3; margin: 10px 0;">
        ${comment}
      </blockquote>
      <p>View the details <a href="${url}" style="color: #4CAF50; text-decoration: none;">here</a>.</p>
    </div>
  `
};

module.exports = emailTemplates;
