class CreateFlowers < ActiveRecord::Migration[8.1]
  def change
    create_table :flowers do |t|
      t.string :hex_id, null: false
      t.string :gene, null: false
      t.string :species, null: false
      t.string :color, null: false

      t.timestamps
    end

    add_index :flowers, [ :species, :hex_id ], unique: true
    add_index :flowers, [ :species, :gene ], unique: true
    add_index :flowers, [ :species, :color ]
  end
end
