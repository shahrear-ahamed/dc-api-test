const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const participantUserSchema = new Schema(
	{
		createdFromDepartment: {
			type: String
		},
		dateReceived: {
			type: Date,
			default: Date.now
		},
		name: {
			type: String
		},
		email: {
			type: String,
			unique: true
		},
		phone: {
			type: String
		},
		NDISNumber: {
			type: String
		},
		planStartDate: {
			type: Date
		},
		planEndDate: {
			type: Date
		},
		serviceRequestedDate: {
			type: Date
		},
		commencementDate: {
			type: Date
		},
		isDateCompleted: {
			type: Boolean,
			default: false
		},
		availAbleFunding: {
			type: [String]
		},
		decliningReason: {
			type: String
		},
		completionStatus: {
			isComplete: {
				type: Boolean
			},
			status: {
				type: String,
				enum: ["In Progress", "Complete", "Sent to department", "Service commenced"],
				default: "In Progress"
			},
			completedBy: {
				type: String
			},
			completionDate: {
				type: Date
			}
		},
		referralSendingStatus: {
			dateSent: {
				type: Date
			},
			sentBy: {
				type: String
			}
		},
		sendingToDepartmentStatus: {
			dateSent: {
				type: Date
			},
			sentBy: {
				type: String
			}
		},
		creationStatus: {
			createdAt: {
				type: Date
			},
			createdBy: {
				type: String
			},
			email: {
				type: String
			},
			department: {
				type: String
			},
			position: {
				type: String
			},
			role: {
				type: String
			}
		},
		totalFunding: {
			capacityBuilding: Number,
			capitalSupport: Number,
			coreSupport: Number
		},
		currentFunding: {
			capacityBuilding: Number,
			capitalSupport: Number,
			coreSupport: Number
		},
		ROC: {
			ROCTable: [
				{
					SupportItemName: String,
					SupportItemNumber: String,
					Price: Number,
					Day: String,
					StartTime: String,
					Quantity: Number,
					EndTime: String,
					Frequency: String,
					Cost: Number,
					MonthlyCost: Number,
					PricingType: String
				}
			],
			budgetStatus: {
				remainingFunds: Number,
				weeksRemaining: Number,
				monthsRemaining: Number,
				totalPlannedCost: Number,
				plannedBudgetLeft: Number,
				numberOfWeekBudget: Number,
				weeksLess: Number,
				totalMonthlyCost: Number
			}
		},
		fundingConfirmed: {
			type: Boolean
		},
		fundManagement: {
			managementType: {
				type: String,
				enum: ["Self Managed", "Agency Managed", "Plan Managed"]
			},
			managementName: {
				type: String
			},
			organisation: {
				type: String
			},
			email: {
				type: String
			},
			phone: {
				type: String
			},
			isComplete: {
				type: Boolean,
				default: false
			}
		},
		serviceRequested: {
			type: String
		},
		details: {
			dob: {
				type: Date
			},
			address: {
				type: String
			},
			cultureDetails: {
				type: String
			},
			countryOfBirth: {
				type: String
			},
			language: {
				type: String
			},
			interpreterRequired: {
				type: Boolean
			},
			interpreterLanguage: {
				type: String
			},
			legalGuardian: {
				type: Boolean
			},
			primaryContact: {
				type: Boolean
			},
			hasEmergencyContact: {
				type: Boolean
			},
			emergencyContact: {
				emergencyContactName: {
					type: String
				},
				emergencyContactPhone: {
					type: String
				},
				emergencyContactRelation: {
					type: String
				},
				emergencyContactEmail: {
					type: String
				}
			},
			legalGuardianDetails: {
				name: {
					type: String
				},
				phone: {
					type: String
				},
				email: {
					type: String
				}
			},
			primaryContactDetails: {
				name: {
					type: String
				},
				phone: {
					type: String
				},
				email: {
					type: String
				},
				relation: {
					type: String
				}
			},
			preferredSupportWorker: {
				type: String,
				enum: ["Male", "Female", "No Preference"]
			},
			isComplete: {
				type: Boolean,
				default: false
			}
		},
		disabilityDetails: {
			primaryDisability: {
				type: String
			},
			secondaryDisability: {
				type: String
			},
			challengingBehaviours: {
				type: String
			},
			medicalCondition: {
				type: String
			},
			specificTrainingRequired: {
				type: Boolean
			},
			trainingFundedBy: {
				type: String
			},
			trainingRequired: {
				type: String
			},
			isComplete: {
				type: Boolean,
				default: false
			}
		},
		BSPDetails: {
			havePositiveBehaviourSupportPlan: {
				type: Boolean
			},
			requireBSP: {
				type: Boolean
			},
			requiredBSPDetails: {
				type: String
			},
			requiredBSPInstructions: {
				type: String
			},
			practitionerDetailsProvided: {
				type: Boolean
			},
			practitionerId: {
				type: String
			},
			trainingRequiredForStaff: {
				type: Boolean
			},
			trainingFundedBy: {
				type: String
			},
			BSPPlanProvided: {
				type: Boolean
			},
			dateOfPlan: {
				type: Date
			},
			isComplete: {
				type: Boolean,
				default: false
			}
		},
		alliedHealthDetails: {
			alliedHealthNeeded: {
				type: Boolean
			},
			listOfAlliedHealth: {
				type: [String],
				default: []
			},
			isComplete: {
				type: Boolean,
				default: false
			}
		},
		medicalCondition: {
			type: [String]
		},
		trainingRequired: {
			type: [
				{
					trainingName: String,
					trainingPurpose: String,
					staffAttendance: Boolean
				}
			]
		},
		carePlan: {
			type: [String]
		},
		staffAssigned: {
			type: Schema.Types.ObjectId,
			ref: "Staff"
		},
		serviceAgreement: {
			type: [{}]
		},
		invoiceSent: {
			type: [{}]
		},
		fundingVerified: {
			type: Boolean
		},
		externalReferral: {
			type: Schema.Types.ObjectId,
			ref: "Referee"
		},
		taskList: {
			type: [
				{
					title: String,
					status: {
						type: String,
						enum: ["Not Started", "In Progress", "Completed"]
					},
					note: String,
					completedBy: String,
					completedDate: Date,
					deletable: Boolean
				}
			]
		},
		taskCompletionPercentage: {
			type: Number,
			default: 0
		},
		directSupports: {
			allergiesDetails: {
				haveAllergies: Boolean,
				allergiesList: String,
				hasEmergencyManagementPlan: Boolean,
				allergiesNote: String,
				isComplete: {
					type: Boolean,
					default: false
				}
			},
			diabetesDetails: {
				haveDiabetes: Boolean,
				hasDiabetesPlan: Boolean,
				hasSpecificDietPlan: Boolean,
				isComplete: {
					type: Boolean,
					default: false
				}
			},
			medicalStaffIds: {
				type: [String],
				default: []
			},
			BSPStaffIds: {
				type: [String],
				default: []
			}
		},

		// From Referral
		referralSource: {
			type: String
		},
		referralStatus: {
			type: String,
			enum: ["Pending", "Sent to intake", "Accepted", "Declined"]
		},
		commenceStatus: {
			commenceDoneBy: {
				type: String
			},
			commenceDoneOn: {
				type: Date
			}
		},
		referralHandledOn: {
			type: Date
		},
		referralHandledBy: {
			type: String
		},
		hasPlanInformation: {
			type: Boolean
		},
		primaryContactDetails: {
			primaryContactName: {
				type: String
			},
			primaryContactNumber: {
				type: String
			},
			primaryContactRelation: {
				type: String
			}
		},
		currentService: {
			type: [String]
		},
		hasKnowledgeOfMedicalCondition: {
			type: Boolean
		},
		preferredConnectingMethod: {
			type: String
		},
		otherConnectingMethod: {
			type: String
		},
		comments: [
			{
				comment_id: Number,
				time: String,
				name: String,
				email: String,
				comment: String,
				url: String,
				mentions: [
					{
						name: {
							type: String
						},
						email: {
							type: String
						},
						url: {
							type: String
						}
					}
				],
				replies: [
					{
						comment_id: Number,
						time: String,
						name: String,
						email: String,
						comment: String
					}
				]
			}
		],
		anyInvoiceNotReceived: {
			type: Boolean
		},
		invoices: {
			type: [
				{
					invoiceNo: {
						type: String
					},
					submitted: {
						type: String,
						enum: ["Submitted", "Not Submitted"],
						default: "Not Submitted"
					},
					submittedDate: {
						type: Date
					},
					amountReceived: {
						type: String,
						enum: ["Select Option", "Received", "Not Received"]
					},
					amountReceivedDate: {
						type: Date
					},
					status: {
						type: String,
						enum: ["Invoice not submitted", "Amount not received", "Completed"]
					},
					submittedBy: {
						type: String
					},
					amountReceivedBy: {
						type: String
					}
				}
			]
		},
		invoiceProgress: {
			type: Number,
			default: 0
		},
		initialAssignment: {
			type: [
				{
					_id: String,
					name: String,
					email: String,
					position: String,
					permissionLevel: String,
					employeeId: String
				}
			]
		},
		finalAssignments: {
			type: [
				{
					_id: String,
					name: String,
					email: String,
					position: String,
					permissionLevel: String,
					employeeId: String,
					assignedBy: String,
					assignedDate: Date
				}
			]
		},
		initialIntakeAssignment: {
			type: [
				{
					_id: String,
					name: String,
					email: String,
					position: String,
					permissionLevel: String,
					employeeId: String
				}
			]
		},
		finalIntakeAssignment: {
			_id: String,
			name: String,
			email: String,
			position: String,
			permissionLevel: String,
			employeeId: String,
			assignedBy: String,
			assignedDate: Date
		}
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const ParticipantUser = mongoose.model("ParticipantUser", participantUserSchema);
module.exports = ParticipantUser;
